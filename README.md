# Deceng Pasal

Reads an Indonesian contract clause by clause and shows, in plain words, which clauses are fair, which deserve a question and which are lopsided. It drafts the message with which to negotiate them, writes balanced agreements, and works out what is due when employment ends. The interface is in Indonesian.

> Alat bantu analisis edukatif berbasis AI — bukan pengganti nasihat hukum resmi advokat. (An educational tool, not a substitute for a lawyer.)

## What works today

- **Your own contract** as a PDF, as photos, as a scan or as pasted text. Text recognition (tesseract.js, Indonesian) runs in the browser and copes with shadows and tilted pages.
- **Quick check on the device**: forty-five fixed rules for employment, rent, service and loan contracts. Each looks for one harmful pattern, cites the law, and is tested with a harmful sentence and a harmless one in similar words.
- **Thorough check with Gemini**, only on request. It judges every clause from the side of the reader.
- **Negotiation messages**: for each risky clause a polite message and a fair replacement wording, to copy one by one or as one message.
- **Agreement builder**: freelance work, rent, loan, sale and confidentiality. The wording protects both sides, the preview follows the form, and the PDF has justified text, initials on every page, signatures and a box for the Rp10,000 duty stamp. A test runs the rules of this app over every variant of every template, and none may object.
- **Calculator** for the compensation of fixed-term contracts, severance, long-service pay and compensation of rights under Law 27 of 2026, with the formula and the article beside each amount.
- **Three sample contracts** with complete notes: a fixed-term employment contract, a yearly lease and a freelance web project. Every note quotes the words it is about and links to the law behind it. The parties are fictitious.
- **Fairness score** with a fixed formula: 100 × 0.86^(high-risk clauses) × 0.95^(clauses worth a question). Fair clauses add nothing, so they cannot hide a trap.
- **Heat strip**: the whole contract as one line, each clause as long as its text and in the colour of its verdict.
- **Document reader in the browser** (pdf.js): joins lines into paragraphs, drops letterheads and page numbers, separates two languages printed side by side, and splits the text into clauses.
- **Daylight reading mode**, and offline use after the first visit.

## How the AI is kept honest

- It chooses legal references by id from a [catalogue](src/lib/law/articles.ts) of articles that were looked up. Anything else is dropped, so it cannot invent an article.
- Every quote is looked up in the clause again. A quote that does not stand there is not underlined.
- The fixed rules stay on guard: a clause that they object to is never shown as fair because the model says so.
- The score comes from the formula and not from the model.
- When the rules find nothing, the app shows no score at all, because finding nothing is not the same as being safe.

Judgements can still be wrong. No lawyer has reviewed them, nor the agreement templates.

## Privacy

What is typed into the builder waits in the session storage of the tab and disappears with it. The calculator keeps nothing. Files and photos are read in the memory of the tab and are never uploaded. They are gone after a reload. The Content Security Policy lets the page talk to its own origin only.

If you press "Nilai dengan AI", the text of the clauses goes to Google Gemini through [one server route](src/app/api/ai/audit-contract/route.ts), which stores nothing and logs nothing about the contract. The opening and the signatures stay behind, and numbers, e-mail addresses and names that are recognised are taken out first. The page shows the exact text before you send it. Contracts without numbered clauses are sent whole, and the page says so. Google handles the text under the [Gemini API terms](https://ai.google.dev/gemini-api/terms).

## Development

Node.js 22 or later.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # rules, splitter, AI route, masking, labour law tables, templates, and real PDFs made during the test
npm run lint && npm run typecheck && npm run build
```

| Variable | Needed | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | no | Switches the thorough check on. Server only. |
| `GEMINI_MODEL` | no | Another model than `gemini-3.5-flash-lite` |

Without a key everything else works. The legal basis of the notes is in [docs/law.md](docs/law.md).

Built with Next.js 15, React 19, TypeScript (strict), Tailwind CSS 4, Radix UI, Framer Motion, the AI SDK, pdf.js, jsPDF and tesseract.js, by [Andi Bachdar Dachlan Daimina](https://andi-bachdar-dd.vercel.app).
