import type { Clause, Finding } from "@/lib/contract/types";

const nameOf = ({ label, title }: Pick<Clause, "label" | "title">) => (title ? `${label} (${title})` : label);

/** One proposal, ready to paste into WhatsApp or an e-mail. */
export function letterFor(clause: Pick<Clause, "label" | "title">, finding: Finding): string {
  return finding.ask ? `Halo Bapak/Ibu, terima kasih atas draf perjanjiannya. Saya ingin membicarakan ${nameOf(clause)}.\n\n${finding.ask.message}\n\nUsulan bunyinya:\n“${finding.ask.revision}”\n\nApakah bisa kita sesuaikan? Terima kasih.` : "";
}

/** All proposals in one message, in the order of the contract. */
export function letterForAll(clauses: readonly Clause[], findings: readonly Finding[]): string {
  const points = clauses.flatMap((clause) => findings.filter((finding) => finding.clause === clause.id && finding.ask).map((finding) => ({ clause, ask: finding.ask! })));
  const list = points.map(({ clause, ask }, index) => `${index + 1}. ${nameOf(clause)}\n${ask.message}\nUsulan bunyinya: “${ask.revision}”`).join("\n\n");
  return `Halo Bapak/Ibu, terima kasih atas draf perjanjiannya. Saya sudah membacanya dan pada dasarnya ingin melanjutkan. Ada ${points.length} hal yang ingin saya sepakati dulu:\n\n${list}\n\nSaya siap membicarakannya kapan pun Bapak/Ibu sempat. Terima kasih.`;
}
