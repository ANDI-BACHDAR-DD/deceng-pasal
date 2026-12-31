"use client";

import { CircleCheck, Download, FileSearch, LoaderCircle, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { SaveButton } from "@/components/archive/save-button";
import { Button } from "@/components/ui/button";
import { control, Labelled, MoneyInput, NumberInput, Switcher } from "@/components/ui/field";
import { gapsIn, toText } from "@/lib/agreement/model";
import { draw, sectionsOf, templateOf, TEMPLATES, visible, type Field } from "@/lib/agreement/templates";
import { contextOf } from "@/lib/audit/context";
import { auditOffline } from "@/lib/audit/offline";
import { saveDraft } from "@/lib/cloud/client";
import { draftOf } from "@/lib/cloud/records";
import { segment } from "@/lib/contract/segment";
import type { Kind } from "@/lib/contract/types";
import { save } from "@/lib/save";
import { cn } from "@/lib/utils";
import { useBuilder, valuesOf } from "@/stores/builder";
import { useReader } from "@/stores/reader";
import { Sheet } from "./sheet";

const KINDS: Record<string, Kind> = { freelance: "SERVICE", sewa: "RENT", pinjaman: "LOAN", "jual-beli": "OTHER", nda: "OTHER" };

function Control({ field, value }: { field: Field; value: string }) {
  const set = (next: string) => useBuilder.getState().set(field.id, next);
  return (
    <Labelled label={field.label} hint={field.hint} className={cn("min-w-0", field.wide && "sm:col-span-2")}>
      {(ids) => {
        if (field.type === "money") return <MoneyInput {...ids} value={value} onValue={set} />;
        if (field.type === "number") return <NumberInput {...ids} value={value} onValue={set} max={field.max} unit={field.unit} />;
        if (field.type === "choice") return <select {...ids} value={value} onChange={(event) => set(event.target.value)} className={control}>{field.options.map(([one, text]) => <option key={one} value={one}>{text}</option>)}</select>;
        if (field.type === "lines") return <textarea {...ids} value={value} onChange={(event) => set(event.target.value)} rows={4} maxLength={3000} className={cn(control, "resize-y")} />;
        return <input {...ids} type={field.type === "date" ? "date" : "text"} value={value} onChange={(event) => set(event.target.value)} maxLength={200} autoComplete="off" className={control} />;
      }}
    </Labelled>
  );
}

export function Builder() {
  const router = useRouter();
  const state = useBuilder();
  const template = templateOf(state.template);
  const values = valuesOf(state);
  // Typing stays quick while the sheet and its check follow a moment later.
  const late = useDeferredValue(state);
  const agreement = useMemo(() => draw(templateOf(late.template), valuesOf(late)), [late]);
  const gaps = gapsIn(agreement);
  const findings = useMemo(() => {
    const contract = segment(toText(agreement));
    return auditOffline(contract, contextOf(contract, KINDS[late.template] ?? "OTHER")).findings;
  }, [agreement, late.template]);
  const [view, setView] = useState<"FORM" | "SHEET">("FORM");
  const top = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [trouble, setTrouble] = useState(false);

  async function download() {
    setSaving(true);
    setTrouble(false);
    try {
      const { agreementPdf, fileNameOf } = await import("@/lib/agreement/pdf");
      const fresh = draw(template, valuesOf(useBuilder.getState()));
      save((await agreementPdf(fresh)).output("blob"), fileNameOf(fresh));
    } catch {
      setTrouble(true);
    } finally {
      setSaving(false);
    }
  }
  function inspect() {
    useReader.getState().open({ name: template.name, text: toText(agreement), pages: null, seen: false, blurred: false });
    router.push("/?dokumen=1");
  }

  return (
    <div className="mt-8">
      <fieldset>
        <legend className="sr-only">Jenis perjanjian</legend>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
          {TEMPLATES.map((one) => (
            <label key={one.id} className="flex cursor-pointer flex-col rounded-2xl border bg-raised/60 px-4 py-3.5 transition-colors hover:bg-raised-2 has-checked:border-gold has-checked:bg-gold/10 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-ink max-sm:justify-center max-sm:py-3 max-sm:last:col-span-2">
              <input type="radio" name="template" value={one.id} checked={one.id === template.id} onChange={() => state.choose(one.id)} className="sr-only" />
              <span className="font-serif text-lg leading-snug font-semibold tracking-[-0.01em]">{one.name}</span>
              <span className="mt-1 text-note leading-snug text-muted max-sm:hidden">{one.use}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div ref={top} className="scroll-mt-20" />
      <Switcher label="Tampilan" value={view} onValue={setView} options={[["FORM", "Isian"], ["SHEET", "Pratinjau"]]} className="glass glass-thick sticky top-[4.25rem] z-30 mt-5 scroll-mt-20 rounded-xl lg:hidden" />
      <div className="mt-6 grid items-start gap-x-10 gap-y-8 lg:grid-cols-[25rem_minmax(0,1fr)] xl:grid-cols-[28rem_minmax(0,1fr)]">
        <form onSubmit={(event) => event.preventDefault()} className={cn("space-y-8", view === "SHEET" && "max-lg:hidden")}>
          <div className="flex flex-wrap items-center gap-2"><Button size="sm" onClick={state.example}>Isi dengan contoh</Button><Button size="sm" variant="ghost" onClick={state.clear}>Kosongkan</Button></div>
          {template.hint ? <p className="rounded-2xl border border-line-strong bg-raised px-4 py-3 text-note text-pretty">{template.hint}</p> : null}
          {sectionsOf(template).map((section) => (
            <section key={section.title}>
              <h2 className="font-serif text-xl font-semibold tracking-[-0.015em]">{section.title}</h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">{section.fields.filter((field) => visible(field, values)).map((field) => <Control key={field.id} field={field} value={values[field.id] ?? ""} />)}</div>
            </section>
          ))}
          <p className="border-t pt-5 text-note text-pretty text-muted">Isian ini hanya ada di tab ini dan terhapus saat tab ditutup.</p>
        </form>
        <div className={cn("min-w-0", view === "FORM" && "max-lg:hidden")}>
          <div className="glass mb-4 grid gap-4 rounded-3xl p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="space-y-1.5 text-body" aria-live="polite">
              {findings.length === 0 ? (
                <p className="flex items-start gap-2"><CircleCheck className="mt-0.5 size-5 shrink-0 text-fair-ink" aria-hidden="true" />Tidak ada pola merugikan yang cocok.</p>
              ) : findings.map((finding) => <p key={finding.headline} className="flex items-start gap-2"><TriangleAlert className="mt-0.5 size-5 shrink-0 text-caution-ink" aria-hidden="true" /><span><strong className="font-semibold">{finding.headline}.</strong> {finding.plain}</span></p>)}
              <p className="text-note text-muted">{gaps.length === 0 ? "Semua isian lengkap." : `${gaps.length} isian masih kosong dan akan dicetak sebagai titik-titik.`}</p>
            </div>
            <div className="flex flex-wrap gap-2 whitespace-nowrap">
              <Button variant="primary" className="flex-1" disabled={saving} onClick={() => void download()}>{saving ? <LoaderCircle className="animate-spin" /> : <Download />}Unduh PDF</Button>
              <Button className="flex-1" onClick={inspect}><FileSearch />Periksa pasal</Button>
            </div>
            <div className="empty:hidden sm:col-span-2"><SaveButton key={JSON.stringify(values)} what="Isiannya disimpan di akun Anda, tanpa NIK atau NIB." onSave={(person) => saveDraft(draftOf(template.id, values), person)} /></div>
            {trouble ? <p role="alert" className="text-note font-medium text-high-ink sm:col-span-2">PDF gagal dibuat. Periksa koneksi internet, lalu coba lagi.</p> : null}
          </div>
          <Sheet agreement={agreement} />
          <div className="mt-5 space-y-2 text-note text-pretty text-muted">
            <p>Meterai Rp10.000 adalah pajak atas dokumen perjanjian (UU 10/2020) dan bukan syarat sah. Untuk kertas pakai meterai tempel, dan untuk PDF beli e-Meterai di distributor resmi lalu bubuhkan di kotak yang tersedia sebelum ditandatangani.</p>
            <p>Setelah semua pihak tanda tangan, <Link href="/verify" className="font-semibold text-ink underline decoration-line-strong underline-offset-4">catat sidik jari PDF-nya</Link>, supaya perubahan belakangan ketahuan.</p>
            <p>Templat ini belum ditinjau advokat. Untuk nilai besar atau keadaan khusus, minta advokat atau notaris membacanya dulu.</p>
          </div>
        </div>
      </div>
      <div className={cn("sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 mt-6 md:bottom-4 lg:hidden", view === "SHEET" && "hidden")}><Button variant="primary" size="lg" className="w-full" onClick={() => { setView("SHEET"); top.current?.scrollIntoView(); }}>Lihat pratinjau</Button></div>
    </div>
  );
}
