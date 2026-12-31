# Deceng Pasal

Reads an Indonesian contract clause by clause and shows, in plain words, which clauses are fair, which deserve a question and which are lopsided. The interface is in Indonesian. The document never leaves the device.

> Alat bantu analisis edukatif berbasis AI — bukan pengganti nasihat hukum resmi advokat. (An educational tool, not a substitute for a lawyer.)

## What works today

- **Three sample contracts** with complete notes: a fixed-term employment contract, a yearly lease and a freelance web project. Every note quotes the words it is about and links to the law behind it. The parties are fictitious.
- **Fairness score** with a fixed formula: 100 × 0.86^(high-risk clauses) × 0.95^(clauses worth a question). Fair clauses add nothing, so they cannot hide a trap.
- **Heat strip**: the whole contract as one line, each clause as long as its text and in the colour of its verdict.
- **PDF reader in the browser** (pdf.js): joins lines into paragraphs, drops letterheads and page numbers, separates two languages printed side by side, and splits the text into clauses.
- **Daylight reading mode**, and offline use after the first visit.

Your own contracts are split into clauses but not yet assessed. Scanned pages and photos cannot be read yet.

## Privacy

There is no server code and no upload. The Content Security Policy lets the page talk to its own origin only, so the browser itself enforces this. A document lives in the memory of the tab and is gone after a reload.

## Development

Node.js 22 or later.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # splitter, score, samples, and real PDFs made during the test
npm run lint && npm run typecheck && npm run build
```

No environment variables are needed. The legal basis of the notes is in [docs/law.md](docs/law.md).

Built with Next.js 15, React 19, TypeScript (strict), Tailwind CSS 4, Radix UI, Framer Motion and pdf.js, by [Andi Bachdar Dachlan Daimina](https://andi-bachdar-dd.vercel.app).
