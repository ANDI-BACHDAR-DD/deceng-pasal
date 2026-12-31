import { useMemo } from "react";
import { rosette } from "@/lib/integrity/seal";
import { cn } from "@/lib/utils";

const RADIUS = 98;
/** The rosette of a file. It is decoration for whoever can't see it: the digest stands beside it as text. */
export function Seal({ digest, className }: { digest: string; className?: string }) {
  const paths = useMemo(() => rosette(digest).map((line) => `M${line.map(([x, y]) => `${(x * RADIUS).toFixed(1)} ${(y * RADIUS).toFixed(1)}`).join("L")}Z`), [digest]);
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" className={cn("shrink-0", className)} fill="none" stroke="currentColor" strokeWidth="0.75">
      {paths.map((path, index) => <path key={`${digest}${index}`} d={path} pathLength={1} strokeDasharray="1" className="animate-engrave" style={{ animationDelay: `${index * 35}ms` }} />)}
    </svg>
  );
}
