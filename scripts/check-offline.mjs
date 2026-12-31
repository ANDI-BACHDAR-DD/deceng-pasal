// Starts the production build and asks for every address that the service worker wants to store.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const PORT = 3987;
const worker = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
/** @param {string} name @returns {string[]} */
const list = (name) => JSON.parse(new RegExp(`const ${name} = (\\[.*\\]);`).exec(worker)?.[1] ?? "[]");
const wanted = [...list("FILES"), ...list("PAGES")];
if (wanted.length < 10) throw new Error("The list of offline files is missing. Run the build first.");

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { stdio: "ignore" });
try {
  const base = `http://localhost:${PORT}`;
  for (let attempt = 0; ; attempt += 1) {
    if (await fetch(base).then(({ ok }) => ok, () => false)) break;
    if (attempt === 60) throw new Error("The server did not start.");
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  const missing = [];
  for (const path of wanted) {
    const { ok, status } = await fetch(base + path);
    if (!ok) missing.push(`${status} ${path}`);
  }
  if (missing.length > 0) throw new Error(`These would break the offline mode:\n${missing.join("\n")}`);
  console.log(`${wanted.length} offline addresses answer`);
} finally {
  server.kill();
}
