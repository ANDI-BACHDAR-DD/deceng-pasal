import { Script } from "@/components/reader/script";
import { GAP, signerOf, type Agreement, type Party } from "@/lib/agreement/model";
import { cn } from "@/lib/utils";

/** Text in which empty places show as golden fields with their names. */
export function withGaps(text: string) {
  return text.split(GAP).map((part, index) => (index % 2 === 1 ? <span key={index} className="rounded-[0.25em] bg-gold/20 px-[0.3em] text-[0.92em] text-gold-ink">{part}</span> : part));
}

function Signature({ side, party, stamped }: { side: string; party: Party; stamped: boolean }) {
  return (
    <div className="flex flex-col items-center text-center">
      <p className="font-semibold">{side}</p>
      <p className="text-note text-muted">{party.role}</p>
      <div className="relative my-2 h-24 w-full">
        {stamped ? <div className="absolute top-2 left-[calc(50%-5.75rem)] grid h-20 w-[6.25rem] place-content-center rounded border border-dashed border-line-strong font-sans text-[0.625rem] leading-[1.45] font-semibold text-muted">TEMPEL<br />e-METERAI<br />Rp 10.000</div> : null}
      </div>
      <p className="w-full max-w-52 border-b border-ink pb-0.5 font-semibold">{withGaps(signerOf(party))}</p>
      {party.position ? <p className="mt-0.5 text-note text-muted">{party.position}</p> : null}
    </div>
  );
}

/** The agreement as it will look on paper. */
export function Sheet({ agreement, className }: { agreement: Agreement; className?: string }) {
  const { stamp } = agreement;
  return (
    <article aria-label="Pratinjau perjanjian" data-theme="light" className={cn("relative rounded-md bg-paper px-5 py-9 font-serif text-script shadow-sheet sm:px-12 sm:py-14", className)}>
      <h2 className="text-center text-xl leading-tight font-semibold tracking-[-0.01em] text-balance">{agreement.title}</h2>
      {agreement.number ? <p className="mt-1 text-center">Nomor: {agreement.number}</p> : null}
      <Script paragraphs={agreement.opening} render={withGaps} className="mt-7 text-[1.0625rem]" />
      {agreement.clauses.map((clause, index) => (
        <section key={clause.title} className="mt-8">
          <h3 className="mb-3 text-center leading-snug font-semibold"><span className="block">PASAL {index + 1}</span>{clause.title.toUpperCase()}</h3>
          <Script paragraphs={clause.paragraphs} render={withGaps} className="text-[1.0625rem]" />
        </section>
      ))}
      <Script paragraphs={[agreement.closing]} className="mt-8 text-[1.0625rem]" />
      <p className="mt-8 text-center">{withGaps(`${agreement.place}, ${agreement.date}`)}</p>
      <div className="mt-6 grid grid-cols-2 gap-5">
        <Signature side="PIHAK PERTAMA" party={agreement.first} stamped={stamp === "FIRST" || stamp === "BOTH"} />
        <Signature side="PIHAK KEDUA" party={agreement.second} stamped={stamp === "SECOND" || stamp === "BOTH"} />
      </div>
      {agreement.witnesses.length > 0 ? <div className="mt-8 text-center"><p>Saksi-saksi</p><div className="mt-16 grid grid-cols-2 gap-5">{agreement.witnesses.map((name, index) => <p key={index} className="mx-auto w-full max-w-44 border-b border-ink pb-0.5">{name}</p>)}</div></div> : null}
    </article>
  );
}
