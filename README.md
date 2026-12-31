# Deceng Pasal

[![CI](https://github.com/ANDI-BACHDAR-DD/deceng-pasal/actions/workflows/ci.yml/badge.svg)](https://github.com/ANDI-BACHDAR-DD/deceng-pasal/actions/workflows/ci.yml)

Reads an Indonesian contract clause by clause and shows, in plain words, which clauses are fair, which deserve a question and which are lopsided. It drafts the message with which to negotiate them, writes balanced agreements, works out what is due when employment ends, and tells whether a signed PDF is still the same. The interface is in Indonesian.

**Live: [deceng-pasal.vercel.app](https://deceng-pasal.vercel.app)**

> Alat bantu analisis edukatif berbasis AI — bukan pengganti nasihat hukum resmi advokat. (An educational tool, not a substitute for a lawyer.)

## Try it in two minutes

No account and no key are needed.

1. **[Periksa](https://deceng-pasal.vercel.app)**: open one of the three sample contracts. Press a colour on the right to see only the clauses of that kind, and "Kalimat negosiasi" under a note for the message to send.
2. **[Buat](https://deceng-pasal.vercel.app/builder)**: press "Isi dengan contoh" and then "Unduh PDF". Set the interest of a loan to 48% a year and watch the check object.
3. **[Hitung](https://deceng-pasal.vercel.app/calculator)**: choose "Karyawan tetap" and a reason. Each amount shows its formula and its article.
4. **[Cocokkan](https://deceng-pasal.vercel.app/verify)**: press "Coba dengan dua contoh". Two PDFs look alike, but one has another fee and another warranty.

## What it does

| Page | |
| --- | --- |
| `/` | **Audit.** Takes a PDF, photos, a scan or pasted text. Forty-five fixed rules for employment, rent, service and loan contracts answer at once on the device. Gemini judges every clause on request. Each risky clause gets a polite message and a fair wording. |
| `/builder` | **Agreements.** Freelance work, rent, loan, sale and confidentiality. The preview follows the form, and the PDF has justified text, initials on every page, signatures and a box for the Rp10,000 duty stamp. |
| `/calculator` | **Labour rights.** Compensation of fixed-term contracts, severance, long-service pay and compensation of rights under Law 27 of 2026. |
| `/verify` | **Integrity.** The SHA-256 of a PDF, a certificate, a link that carries the code, and a comparison of two files that names the clauses and words that changed. |
| `/archive` | **Archive**, only on sites with Supabase. Keeps the reports and drafts that somebody chooses to save. |

The app can be installed and works offline after the first visit, except for the AI and the archive. It has a dark mode and a daylight mode for long texts.

## How a contract is checked

```mermaid
flowchart TB
  subgraph Device["Browser of the visitor"]
    IN["PDF, photo, scan or text"] --> EX["pdf.js reads the text layer<br/>tesseract.js reads pictures"]
    EX --> SEG["Segmenter<br/>opening, clauses, signatures"]
    SEG --> RULES["45 fixed rules<br/>answer at once, also offline"]
    SEG -. "only after 'Nilai dengan AI'" .-> MASK["Masking<br/>names, ID, phone and account numbers"]
    RULES --> VIEW["Score, heat strip, notes,<br/>negotiation messages"]
    CHECK["Strict check<br/>quotes, article ids, rules on guard"] --> VIEW
  end
  subgraph Server["Next.js route /api/ai/audit-contract"]
    GUARD["Same origin, size and rate limits"] --> AI["Gemini, structured output"]
  end
  MASK --> GUARD
  AI --> CHECK
  LAW[("Catalogue of articles<br/>that were looked up")] --- RULES
  LAW --- AI
  LAW --- CHECK
```

## How a file is verified

```mermaid
flowchart LR
  PDF["Signed PDF"] --> SHA["Web Crypto<br/>SHA-256 of all bytes"]
  SHA --> CERT["Certificate PDF<br/>digest, size, time of the device"]
  SHA --> LINK["Link<br/>/verify#sha256=…"]
  OTHER["PDF that arrives later"] --> SHA2["SHA-256"]
  CERT --> CMP{"Same digest?"}
  LINK --> CMP
  SHA --> CMP
  SHA2 --> CMP
  CMP -- yes --> OK["AUTHENTIC • UNMODIFIED"]
  CMP -- no --> BAD["TAMPERED • HASH MISMATCH"]
  BAD --> DIFF["Two PDFs with text:<br/>clauses and words that changed"]
```

All of this happens in the browser. The code in the link stands behind the `#`, which browsers don't send to a server.

**What a digest proves.** Two files with the same digest have the same content. It does not prove who signed, and the time on the certificate comes from the clock of the device. Anybody can make such a certificate, so it is useful when both sides get the code on the day of the signature. It is neither a certified electronic signature nor a trusted timestamp. A different digest means that the file changed. That can be fraud, and it can be a PDF that somebody saved again, which is why the page compares the words as well. Pictures, handwriting, comments and form fields are not compared.

## How the AI is kept honest

- It chooses legal references by id from a [catalogue](src/lib/law/articles.ts) of articles that were looked up. Anything else is dropped, so it cannot invent an article.
- Every quote is looked up in the clause again. A quote that does not stand there is not underlined.
- The fixed rules stay on guard: a clause that they object to is never shown as fair because the model says so.
- The score comes from a formula and not from the model: 100 × 0.86^(high-risk clauses) × 0.95^(clauses worth a question). Fair clauses add nothing, so they cannot hide a trap.
- When the rules find nothing, the app shows no score at all, because finding nothing is not the same as being safe.

Judgements can still be wrong. No lawyer has reviewed them, nor the agreement templates. The legal basis is in [docs/law.md](docs/law.md).

## Privacy

- **Files and photos** are read in the memory of the tab, never uploaded, and gone after a reload. That goes for the check and for the verification.
- **The builder** keeps what is typed in the session storage of the tab. It disappears with the tab. The calculator keeps nothing.
- **"Nilai dengan AI"** sends the text of the clauses to Google Gemini through [one server route](src/app/api/ai/audit-contract/route.ts), which stores nothing and logs nothing about the contract. The opening and the signatures stay behind, and numbers, e-mail addresses and names that are recognised are taken out first. The page shows the exact text before it goes. Contracts without numbered clauses are sent whole, and the page says so. Google handles the text under the [Gemini API terms](https://ai.google.dev/gemini-api/terms).
- **The archive** stores a report or a draft only when somebody presses "Simpan ke arsip". A report holds the score, the notes and short masked quotes, not the contract. A draft holds what was typed, without the ID numbers. Row-level security lets only the owner read it. It is not end-to-end encrypted.
- The Content Security Policy lets the page talk to its own origin, to the Supabase project if one is configured, and to nobody else.

## Development

Node.js 22 or later.

```bash
git clone https://github.com/ANDI-BACHDAR-DD/deceng-pasal.git
cd deceng-pasal
npm install
cp .env.example .env.local   # optional, everything but the AI and the archive works without it
npm run dev                  # http://localhost:3000
npm test
npm run lint && npm run typecheck && npm run build
```

The tests cover the rules with harmful and harmless sentences, the segmenter, masking, the AI route, the tables of the labour law, every variant of every template, digests and single changed bits, real PDFs that are made and read back, and the row-level security in a real PostgreSQL (PGlite). GitHub Actions runs them with the linter, the type check and the production build, and then asks that build for every file of the offline mode.

### Environment

Every variable is optional.

| Variable | Purpose | Public |
| --- | --- | --- |
| `GEMINI_API_KEY` | Switches "Nilai dengan AI" on | **No**, server only |
| `GEMINI_MODEL` | Another model than `gemini-3.5-flash-lite` | No |
| `NEXT_PUBLIC_SUPABASE_URL` | Address of the Supabase project, for the archive | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key of that project | Yes |

The service role key is not needed. It bypasses row-level security, so don't add it.

### Archive

1. Run the file in [`supabase/migrations`](supabase/migrations) in the SQL editor or with the Supabase CLI. It creates the schema `deceng_pasal` with `profiles`, `contract_audits` and `generated_agreements`, so the project can be shared with other apps.
2. Add `https://<your-domain>/auth/callback` to the redirect URLs under Authentication, URL Configuration.
3. Set both `NEXT_PUBLIC_` variables and deploy again. They are read during the build.

### Deployment

Import the repository in Vercel. No setting has to change. `npm run build` also copies pdf.js and the text recognition into `public` and writes the service worker.

## Built with

Next.js 15, React 19, TypeScript (strict), Tailwind CSS 4, Radix UI, Framer Motion, Zustand, Zod, the AI SDK, pdf.js, tesseract.js, jsPDF, Web Crypto and Supabase, by [Andi Bachdar Dachlan Daimina](https://andi-bachdar-dd.vercel.app).
