"use client";

import { useId, type ReactNode } from "react";
import { digits } from "@/lib/words";
import { cn } from "@/lib/utils";

export const control = "block min-h-11 w-full rounded-xl border border-line-strong bg-raised px-3.5 py-2 text-body font-medium placeholder:font-normal placeholder:text-faint";

/** A label, its control, and a hint that screen readers read along with it. */
export function Labelled({ label, hint, className, children }: { label: string; hint?: string | undefined; className?: string; children: (ids: { id: string; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-note font-semibold">{label}</label>
      {children({ id, ...(hint ? { "aria-describedby": `${id}-hint` } : {}) })}
      {hint ? <p id={`${id}-hint`} className="mt-1 text-note text-muted">{hint}</p> : null}
    </div>
  );
}

type Common = { id?: string; "aria-describedby"?: string; className?: string };
/** Rupiah with its dots while one types. The value outside has digits only. */
export function MoneyInput({ value, onValue, className, ...rest }: Common & { value: string; onValue: (value: string) => void }) {
  return (
    <div className={cn("relative", className)}>
      <span aria-hidden="true" className="absolute inset-y-0 left-3.5 flex items-center font-mono text-note text-muted">Rp</span>
      <input {...rest} inputMode="numeric" autoComplete="off" value={value === "" ? "" : digits(Number(value))} onChange={(event) => onValue(event.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 13))} className={cn(control, "pl-10 font-mono tabular-nums")} />
    </div>
  );
}
export function NumberInput({ value, onValue, max, unit, className, ...rest }: Common & { value: string; onValue: (value: string) => void; max: number; unit?: string }) {
  return (
    <div className={cn("relative", className)}>
      <input {...rest} inputMode="numeric" autoComplete="off" value={value} onChange={(event) => {
        const next = event.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 4);
        onValue(next !== "" && Number(next) > max ? String(max) : next);
      }} className={cn(control, "font-mono tabular-nums", unit && (unit.length > 9 ? "pr-40" : "pr-20"))} />
      {unit ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-note text-muted">{unit}</span> : null}
    </div>
  );
}
/** Two or three choices side by side. */
export function Switcher<T extends string>({ label, value, options, onValue, className }: { label: string; value: T; options: readonly (readonly [T, string])[]; onValue: (value: T) => void; className?: string }) {
  const name = useId();
  return (
    <fieldset className={className}>
      <legend className="sr-only">{label}</legend>
      <div className="flex gap-1 rounded-xl border p-1">
        {options.map(([one, text]) => (
          <label key={one} className="flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded-[0.625rem] px-3 text-center text-note font-semibold text-muted transition-colors has-checked:bg-raised-2 has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-ink">
            <input type="radio" name={name} value={one} checked={value === one} onChange={() => onValue(one)} className="sr-only" />{text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
