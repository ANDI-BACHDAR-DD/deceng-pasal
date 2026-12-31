"use client";

import { ArrowUpRight, CalendarRange, Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { control, Labelled, MoneyInput, NumberInput, Switcher } from "@/components/ui/field";
import { useCopy } from "@/hooks/use-copy";
import { compensation, REASONS, reasonOf, severance, tenureBetween, type Outcome } from "@/lib/labour/rights";
import { LAWS, linkOf } from "@/lib/law/sources";
import { rupiah } from "@/lib/words";

type Contract = "PKWT" | "PKWTT";
const GROUPS = [...new Set(REASONS.map((reason) => reason.group))];
const value = (text: string) => (text === "" ? 0 : Number(text));

/** The sum as a slip of paper: each line says where it comes from, so that it can be checked with a pencil. */
function Slip({ title, outcome, summary }: { title: string; outcome: Outcome; summary: string }) {
  const { state, copy } = useCopy();
  const text = `${title}\n${summary}\n\n${outcome.lines.map((line) => `${line.name}: ${rupiah(line.amount)}\n  ${line.formula} (${LAWS[line.basis.law].short} ${line.basis.article})`).join("\n")}\n\nJumlah: ${rupiah(outcome.total)}\nPerkiraan sebelum pajak, dihitung dengan Deceng Pasal.`;
  return (
    <section id="hasil" aria-label="Hasil hitungan" data-theme="light" className="scroll-mt-20 rounded-md bg-paper text-ink shadow-sheet lg:sticky lg:top-22">
      <div className="px-6 pt-7 pb-6 sm:px-8">
        <h2 className="font-serif text-2xl leading-tight font-semibold tracking-[-0.02em]">{title}</h2>
        <p className="mt-1 text-note text-muted">{summary}</p>
        <p aria-live="polite" className="mt-5 font-mono text-[2rem] leading-none font-semibold tracking-[-0.06em] tabular-nums sm:text-[2.5rem]"><span className="sr-only">Jumlah </span>{rupiah(outcome.total)}</p>
        <p className="mt-2 text-note text-muted">Perkiraan sebelum pajak</p>
        {outcome.lines.length > 0 ? (
          <ul className="mt-6 divide-y border-y">
            {outcome.lines.map((line) => (
              <li key={line.name} className="py-3.5">
                <p className="flex items-baseline justify-between gap-4"><span className="font-semibold">{line.name}</span><span className="font-mono text-body font-semibold whitespace-nowrap tabular-nums">{rupiah(line.amount)}</span></p>
                <p className="mt-0.5 font-mono text-xs leading-relaxed text-muted">{line.formula}</p>
                <p className="mt-1.5 text-note text-muted"><a href={linkOf(line.basis)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-gold-ink underline decoration-gold/50 underline-offset-[3px]">{LAWS[line.basis.law].short} {line.basis.article}<ArrowUpRight className="size-3.5" aria-hidden="true" /></a> {line.basis.says}</p>
              </li>
            ))}
          </ul>
        ) : null}
        <ul className="mt-4 space-y-1.5 text-note text-pretty text-muted">{outcome.notes.map((note) => <li key={note}>{note}</li>)}</ul>
        {outcome.lines.length > 0 ? <Button size="md" className="mt-5 w-full" onClick={() => void copy(text)}>{state === "COPIED" ? <Check /> : <Copy />}<span aria-live="polite">{state === "COPIED" ? "Rincian tersalin" : state === "FAILED" ? "Gagal menyalin" : "Salin rincian"}</span></Button> : null}
      </div>
    </section>
  );
}

export function LabourCalculator() {
  const [contract, setContract] = useState<Contract>("PKWT");
  const [basic, setBasic] = useState("5800000");
  const [allowance, setAllowance] = useState("700000");
  const [time, setTime] = useState({ years: "1", months: "0", days: "0" });
  const [byDate, setByDate] = useState(false);
  const [span, setSpan] = useState({ first: "", last: "" });
  const [reasonId, setReasonId] = useState("loss");
  const [leave, setLeave] = useState("");
  const [workdays, setWorkdays] = useState<"5" | "6">("5");
  const [travel, setTravel] = useState("");
  const [parting, setParting] = useState("");

  const wage = value(basic) + value(allowance);
  const reason = reasonOf(reasonId);
  const tenure = { years: value(time.years), months: value(time.months), days: value(time.days) };
  const outcome = contract === "PKWT" ? compensation({ wage, tenure }) : severance({ wage, tenure, reason, leave: value(leave), workdays: workdays === "6" ? 6 : 5, travel: value(travel), parting: value(parting) });
  const shown = [tenure.years ? `${tenure.years} tahun` : "", tenure.months ? `${tenure.months} bulan` : "", tenure.days ? `${tenure.days} hari` : ""].filter(Boolean).join(" ") || "0 hari";

  function pick(next: Partial<typeof span>) {
    const both = { ...span, ...next };
    setSpan(both);
    const between = tenureBetween(both.first, both.last);
    if (between) setTime({ years: String(between.years), months: String(between.months), days: String(between.days) });
  }
  const wrong = span.first !== "" && span.last !== "" && tenureBetween(span.first, span.last) === null;

  return (
    <div className="mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_27rem] xl:gap-x-16">
      <div className="max-w-[40rem] space-y-9">
        <Switcher label="Status kerja" value={contract} onValue={setContract} options={[["PKWT", "Karyawan kontrak (PKWT)"], ["PKWTT", "Karyawan tetap (PKWTT)"]]} />
        <section>
          <h2 className="font-serif text-2xl font-medium tracking-[-0.02em]">Upah sebulan</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Labelled label="Upah pokok">{(ids) => <MoneyInput {...ids} value={basic} onValue={setBasic} />}</Labelled>
            <Labelled label="Tunjangan tetap" hint="Yang dibayar sama setiap bulan. Uang makan harian dan bonus tidak termasuk.">{(ids) => <MoneyInput {...ids} value={allowance} onValue={setAllowance} />}</Labelled>
          </div>
        </section>
        <section>
          <h2 className="font-serif text-2xl font-medium tracking-[-0.02em]">Lama bekerja</h2>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <Labelled label="Tahun">{(ids) => <NumberInput {...ids} max={60} value={time.years} onValue={(years) => setTime({ ...time, years })} />}</Labelled>
            <Labelled label="Bulan">{(ids) => <NumberInput {...ids} max={11} value={time.months} onValue={(months) => setTime({ ...time, months })} />}</Labelled>
            <Labelled label="Hari">{(ids) => <NumberInput {...ids} max={30} value={time.days} onValue={(days) => setTime({ ...time, days })} />}</Labelled>
          </div>
          {byDate ? (
            <div className="mt-4 grid gap-4 rounded-2xl border bg-raised/50 p-4 sm:grid-cols-2">
              <Labelled label="Hari pertama bekerja">{(ids) => <input {...ids} type="date" value={span.first} onChange={(event) => pick({ first: event.target.value })} className={control} />}</Labelled>
              <Labelled label="Hari terakhir bekerja">{(ids) => <input {...ids} type="date" value={span.last} onChange={(event) => pick({ last: event.target.value })} className={control} />}</Labelled>
              {wrong ? <p role="alert" className="text-note font-medium text-high-ink sm:col-span-2">Hari terakhir harus sesudah hari pertama.</p> : null}
            </div>
          ) : <Button variant="ghost" size="sm" className="mt-2 -ml-3" onClick={() => setByDate(true)}><CalendarRange />Hitung dari tanggal</Button>}
        </section>
        {contract === "PKWTT" ? (
          <>
            <section>
              <h2 className="font-serif text-2xl font-medium tracking-[-0.02em]">Alasan berakhir</h2>
              <Labelled label="Alasan" className="mt-3" hint="Efisiensi tidak kami temukan sebagai alasan tersendiri dalam Pasal 231. Kalau itu yang Anda terima, minta perusahaan menyebut dasar hukumnya.">{(ids) => (
                <select {...ids} value={reasonId} onChange={(event) => setReasonId(event.target.value)} className={control}>
                  {GROUPS.map((group) => <optgroup key={group} label={group}>{REASONS.filter((one) => one.group === group).map((one) => <option key={one.id} value={one.id}>{one.name}</option>)}</optgroup>)}
                </select>
              )}</Labelled>
              {reason.parting ? <Labelled label="Uang pisah menurut aturan perusahaan" className="mt-4" hint="Kosongkan kalau tidak diatur. Paling sedikit satu bulan upah.">{(ids) => <MoneyInput {...ids} value={parting} onValue={setParting} />}</Labelled> : null}
            </section>
            <section>
              <h2 className="font-serif text-2xl font-medium tracking-[-0.02em]">Penggantian hak</h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <Labelled label="Cuti yang belum diambil">{(ids) => <NumberInput {...ids} max={60} unit="hari" value={leave} onValue={setLeave} />}</Labelled>
                <Labelled label="Hari kerja seminggu">{(ids) => <select {...ids} value={workdays} onChange={(event) => setWorkdays(event.target.value === "6" ? "6" : "5")} className={control}><option value="5">5 hari</option><option value="6">6 hari</option></select>}</Labelled>
                <Labelled label="Ongkos pulang" hint="Ke tempat Anda diterima bekerja, untuk Anda dan keluarga." className="sm:col-span-2">{(ids) => <MoneyInput {...ids} value={travel} onValue={setTravel} />}</Labelled>
              </div>
            </section>
          </>
        ) : null}
      </div>
      <div className="lg:row-span-2"><Slip title={contract === "PKWT" ? "Uang kompensasi PKWT" : reason.parting ? "Hak saat hubungan kerja berakhir" : "Pesangon dan hak lainnya"} outcome={outcome} summary={`Upah ${rupiah(wage)}, bekerja ${shown}`} /></div>
      <div className="max-w-[40rem]">
        <section className="space-y-2.5 text-note text-pretty text-muted lg:border-t lg:pt-6">
          <p>Rumusnya mengikuti UU 27/2026, yang berlaku sejak 28 Oktober 2026. Hubungan kerja yang berakhir sebelum tanggal itu memakai aturan lama dengan pengali yang berbeda.</p>
          <p>Di usaha mikro dan kecil, besarnya ditentukan dengan kesepakatan (Pasal 250 dan 251), jadi angka ini menjadi bahan berunding.</p>
          <p>Bukan nasihat hukum. Kalau perusahaan menolak membayar, mulai dari perundingan bipartit, lalu minta mediasi di dinas tenaga kerja.</p>
        </section>
      </div>
      {/* On a phone the slip lies below the fields, so the sum follows the thumb. */}
      <a href="#hasil" className="glass glass-thick sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 flex min-h-13 items-center justify-between gap-3 rounded-2xl px-4 md:bottom-4 lg:hidden"><span className="text-note font-semibold text-muted">Jumlah</span><span className="font-mono text-lg font-semibold tracking-[-0.03em] tabular-nums">{rupiah(outcome.total)}</span></a>
    </div>
  );
}
