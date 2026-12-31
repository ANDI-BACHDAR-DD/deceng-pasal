"use client";

import dynamic from "next/dynamic";

/** The reader of PDFs works with files and canvases of the browser, so the server draws only its outline. */
export const IntakeLoader = dynamic(() => import("./desk/intake").then((module) => module.Intake), { ssr: false, loading: () => <div aria-hidden="true" className="glass h-[17.5rem] rounded-3xl opacity-70" /> });
