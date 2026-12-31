// Draws every size of the app icon from one mark. Run it after a change to the logo: npm run icons
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const mark = `<path d="M48 14h72l44 44v112a16 16 0 0 1-16 16H48a16 16 0 0 1-16-16V30a16 16 0 0 1 16-16Z" fill="#EAB308"/><path d="M120 14l44 44h-32a12 12 0 0 1-12-12Z" fill="#8A6400"/><rect x="54" y="80" width="88" height="19" rx="9.5" fill="#D41F44"/><rect x="54" y="112" width="60" height="19" rx="9.5" fill="#FFF3CF"/><rect x="54" y="144" width="74" height="19" rx="9.5" fill="#06694B"/>`;
/** @param {number} radius @param {number} scale share of the icon that the mark takes */
const icon = (radius, scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" rx="${radius}" fill="#0B0E15"/><g transform="translate(${100 - 100 * scale} ${100 - 100 * scale}) scale(${scale})">${mark}</g></svg>`;
const out = new URL("../public/icons/", import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL("icon.svg", out), icon(46, 0.76));
const png = (svg, size, name) => sharp(Buffer.from(svg), { density: 1200 }).resize(size, size).png().toFile(new URL(name, out).pathname);
await png(icon(46, 0.76), 192, "icon-192.png");
await png(icon(46, 0.76), 512, "icon-512.png");
// Android and iOS cut these to their own shape, so they fill the square and keep the mark clear of the edge.
await png(icon(0, 0.6), 512, "maskable-512.png");
await png(icon(0, 0.7), 180, "apple-touch-icon.png");
