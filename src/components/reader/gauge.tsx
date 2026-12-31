"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect } from "react";
import { bandOf } from "@/lib/contract/score";
import { BANDS } from "./risk";

const RADIUS = 86;
const ARC = Math.PI * RADIUS;
/** A place on the half circle: 0 at the left end, 100 at the right end. */
const place = (points: number, radius: number) => {
  const angle = Math.PI * (1 - points / 100);
  return { x: 100 + radius * Math.cos(angle), y: 100 - radius * Math.sin(angle) };
};

/** The dial of a scale. It starts at 100, which every contract has before its clauses are read, and falls to the score. */
export function Gauge({ points, still = false, className }: { /** Null when nothing was found by a check that can't promise anything. */ points: number | null; still?: boolean; className?: string }) {
  const target = points ?? 100;
  const reduced = useReducedMotion();
  const value = useMotionValue(still ? target : 100);
  const shown = useTransform(value, (now) => (points === null ? "–" : String(Math.round(now))));
  const offset = useTransform(value, (now) => ARC * (1 - now / 100));
  const turn = useTransform(value, (now) => (now / 100) * 180 - 90);
  useEffect(() => {
    if (still || reduced) {
      value.set(target);
      return;
    }
    const run = animate(value, target, { type: "spring", stiffness: 42, damping: 11, delay: 0.25 });
    return () => run.stop();
  }, [target, reduced, still, value]);
  const band = BANDS[bandOf(target)];
  return (
    <div role="img" aria-label={points === null ? "Skor keadilan belum bisa dihitung" : `Skor keadilan ${points} dari 100: ${band.name.toLowerCase()}`} className={className}>
      <svg viewBox="0 0 200 124" className="w-full" aria-hidden="true">
        <path d="M14 100a86 86 0 0 1 172 0" fill="none" stroke="var(--raised-2)" strokeWidth="11" strokeLinecap="round" />
        <motion.path d="M14 100a86 86 0 0 1 172 0" fill="none" stroke={points === null ? "var(--line-strong)" : band.stroke} strokeWidth="11" strokeLinecap="round" strokeDasharray={ARC} style={{ strokeDashoffset: offset }} />
        {Array.from({ length: 21 }, (_, index) => index * 5).map((tick) => {
          // The two long marks are the borders between the verdicts.
          const border = tick === 50 || tick === 80;
          const from = place(tick, 74);
          const to = place(tick, border ? 62 : 69);
          return <line key={tick} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={border ? "var(--ink)" : "var(--line-strong)"} strokeWidth={border ? 2 : 1.25} strokeLinecap="round" />;
        })}
        {points === null ? null : <motion.g style={{ rotate: turn, transformBox: "view-box", transformOrigin: "100px 100px" }}><path d="M100 40l3.4 14h-6.8Z" fill="var(--ink)" /></motion.g>}
        <text x="100" y="103" textAnchor="middle" fill="var(--ink)" style={{ font: "600 40px var(--font-jetbrains)", letterSpacing: "-0.06em" }}><motion.tspan>{shown}</motion.tspan></text>
        <text x="100" y="120" textAnchor="middle" fill="var(--faint)" style={{ font: "500 11px var(--font-jetbrains)" }}>dari 100</text>
      </svg>
    </div>
  );
}
