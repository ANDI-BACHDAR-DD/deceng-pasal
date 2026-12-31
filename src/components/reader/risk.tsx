import { Check, CircleHelp, Minus, OctagonAlert, type LucideIcon } from "lucide-react";
import type { Band } from "@/lib/contract/score";
import type { Verdict } from "@/lib/contract/types";

type Look = { name: string; icon: LucideIcon; fill: string; ink: string; mark: string };
/** One colour, one sign and one name for each verdict. The colour is never the only difference. */
export const LOOKS: Record<Verdict, Look> = {
  HIGH_RISK: { name: "Berisiko tinggi", icon: OctagonAlert, fill: "bg-high", ink: "text-high-ink", mark: "bg-high-wash decoration-high" },
  CAUTION: { name: "Perlu ditanyakan", icon: CircleHelp, fill: "bg-caution", ink: "text-caution-ink", mark: "bg-caution-wash decoration-caution" },
  FAIR: { name: "Wajar", icon: Check, fill: "bg-fair", ink: "text-fair-ink", mark: "bg-fair-wash decoration-fair/60" },
  UNSEEN: { name: "Tanpa temuan", icon: Minus, fill: "bg-line-strong", ink: "text-faint", mark: "" },
};
export const BANDS: Record<Band, { name: string; ink: string; stroke: string }> = {
  LOPSIDED: { name: "Berat sebelah", ink: "text-high-ink", stroke: "#f43f5e" },
  NEGOTIATE: { name: "Perlu dirundingkan", ink: "text-caution-ink", stroke: "#f59e0b" },
  BALANCED: { name: "Cukup seimbang", ink: "text-fair-ink", stroke: "#10b981" },
};
export function RiskTag({ risk }: { risk: Verdict }) {
  const { icon: Icon, ink, name } = LOOKS[risk];
  return <span className={`inline-flex items-center gap-1.5 text-note font-bold ${ink}`}><Icon className="size-4 shrink-0" strokeWidth={2.4} aria-hidden="true" />{name}</span>;
}
