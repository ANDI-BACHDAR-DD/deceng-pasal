import type { Finding } from "@/lib/contract/types";
import { cn } from "@/lib/utils";
import { LOOKS } from "./risk";

const MARKER = /^(\(\d{1,2}\)|\(?[a-z]\)|\d{1,2}(?:\.\d{1,2})*[.)]|[a-z][.)]|[ivx]{1,4}[.)]|[•●▪–—-])\s+(.*)$/is;

function Marked({ text, finding }: { text: string; finding: Finding | undefined }) {
  const at = finding ? text.indexOf(finding.excerpt) : -1;
  if (!finding || at < 0) return text;
  return <>{text.slice(0, at)}<mark className={cn("marked", LOOKS[finding.risk].mark)}>{finding.excerpt}</mark>{text.slice(at + finding.excerpt.length)}</>;
}

/** The words of the contract, set like a book. Numbered paragraphs hang on their number. */
export function Script({ paragraphs, finding, className }: { paragraphs: readonly string[]; finding?: Finding | undefined; className?: string }) {
  return (
    <div className={cn("space-y-3 font-serif text-[1.125rem] leading-[1.62] text-script", className)}>
      {paragraphs.map((paragraph, index) => {
        const match = MARKER.exec(paragraph);
        return match ? (
          <p key={index} className="grid grid-cols-[2.1rem_minmax(0,1fr)]"><span className="tabular-nums">{match[1]}</span><span><Marked text={match[2]!} finding={finding} /></span></p>
        ) : (
          <p key={index}><Marked text={paragraph} finding={finding} /></p>
        );
      })}
    </div>
  );
}
