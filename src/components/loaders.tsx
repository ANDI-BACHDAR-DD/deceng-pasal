"use client";

import dynamic from "next/dynamic";

/** The reader of PDFs works with files and canvases of the browser, so the server draws only its outline. */
export const IntakeLoader = dynamic(() => import("./desk/intake").then((module) => module.Intake), { ssr: false, loading: () => <div role="status" className="glass grid h-[18.75rem] place-items-center rounded-3xl text-body text-muted">Menyiapkan pembaca kontrak</div> });
