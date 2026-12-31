import { Suspense } from "react";
import { Desk } from "@/components/desk/desk";
import { Start } from "@/components/desk/start";

/** The start page is ready-made HTML. Which contract lies open is in the address and read by the browser. */
export default function Page() {
  return (
    <Suspense fallback={<Start />}>
      <Desk />
    </Suspense>
  );
}
