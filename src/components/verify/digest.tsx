import { groupsOf } from "@/lib/integrity/digest";
import { cn } from "@/lib/utils";

export function Digest({ value, className }: { value: string; className?: string }) {
  return (
    <p className={cn("font-mono text-[0.875rem] leading-relaxed font-medium", className)}>
      <span className="sr-only">Kode SHA-256: {value}</span>
      <span aria-hidden="true" className="grid grid-cols-[repeat(2,max-content)] gap-x-[1.1em] sm:grid-cols-[repeat(4,max-content)]">{groupsOf(value).map((group, index) => <span key={index}>{group}</span>)}</span>
    </p>
  );
}
