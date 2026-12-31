import type { ReactNode } from "react";
import type { Finding } from "@/lib/contract/types";
import { cn } from "@/lib/utils";
import { LOOKS } from "./risk";

const MARKER = /^(\(\d{1,2}\)|\(?[a-z]\)|\d{1,2}(?:\.\d{1,2})*[.)]|[a-z][.)]|[ivx]{1,4}[.)]|[•●▪–—-])\s+(.*)$/is;

/** Underlines every quote that stands in the text. Where two overlap, the first one wins. */
function Marked({ text, findings }: { text: string; findings: readonly Finding[] }) {
  const spots = findings.flatMap(({ excerpt, risk }) => {
    const at = excerpt === "" ? -1 : text.indexOf(excerpt);
    return at < 0 ? [] : [{ at, end: at + excerpt.length, risk }];
  }).sort((a, b) => a.at - b.at);
  let done = 0;
  const parts = spots.flatMap((spot) => {
    if (spot.at < done) return [];
    const before = text.slice(done, spot.at);
    done = spot.end;
    return [before, <mark key={spot.at} className={cn("marked", LOOKS[spot.risk].mark)}>{text.slice(spot.at, spot.end)}</mark>];
  });
  return <>{parts}{text.slice(done)}</>;
}

/** The words of the contract, set like a book. Numbered paragraphs hang on their number. `render` replaces the underlining, for text with gaps in it. */
export function Script({ paragraphs, findings = [], render, className }: { paragraphs: readonly string[]; findings?: readonly Finding[]; render?: (text: string) => ReactNode; className?: string }) {
  const show = (text: string) => (render ? render(text) : <Marked text={text} findings={findings} />);
  // Letters under numbered paragraphs belong to the number above them.
  const nested = paragraphs.some((paragraph) => /^\(?\d/.test(MARKER.exec(paragraph)?.[1] ?? ""));
  return (
    <div className={cn("space-y-3 font-serif text-[1.125rem] leading-[1.62] text-script", className)}>
      {paragraphs.map((paragraph, index) => {
        const match = MARKER.exec(paragraph);
        return match ? (
          <p key={index} className={cn("grid grid-cols-[2.1rem_minmax(0,1fr)]", nested && /^\(?[a-z]/.test(match[1]!) && "ml-[2.1rem]")}><span className="tabular-nums">{match[1]}</span><span>{show(match[2]!)}</span></p>
        ) : (
          <p key={index}>{show(paragraph)}</p>
        );
      })}
    </div>
  );
}
