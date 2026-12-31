import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CallbackLoader } from "@/components/loaders";
import { cloudConfigured } from "@/lib/cloud/config";

export const metadata: Metadata = { title: "Sedang masuk", robots: { index: false }, referrer: "no-referrer" };

export default function Page() {
  if (!cloudConfigured) notFound();
  return <CallbackLoader />;
}
