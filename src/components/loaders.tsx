"use client";

import dynamic from "next/dynamic";

/** The reader of PDFs works with files and canvases of the browser, so the server draws only its outline. */
export const IntakeLoader = dynamic(() => import("./desk/intake").then((module) => module.Intake), { ssr: false, loading: () => <div role="status" className="glass grid h-[18.75rem] place-items-center rounded-3xl text-body text-muted">Menyiapkan pembaca kontrak</div> });
/** What was typed waits in the storage of the tab, which only the browser knows. */
export const BuilderLoader = dynamic(() => import("./builder/builder").then((module) => module.Builder), { ssr: false, loading: () => <div role="status" className="mt-8 grid h-[40rem] place-items-center rounded-3xl border text-body text-muted">Menyiapkan templat</div> });
/** Digests need the Web Crypto of the browser. */
export const VerifierLoader = dynamic(() => import("./verify/verifier").then((module) => module.Verifier), { ssr: false, loading: () => <div role="status" className="mt-8 grid h-[24rem] place-items-center rounded-3xl border text-body text-muted">Menyiapkan pemeriksa berkas</div> });
/** The session lies in the storage of the browser. */
export const ArchiveLoader = dynamic(() => import("./archive/archive").then((module) => module.Archive), { ssr: false, loading: () => <p role="status" className="mt-8 text-body text-muted">Membuka arsip</p> });
export const CallbackLoader = dynamic(() => import("./archive/callback").then((module) => module.Callback), { ssr: false });
