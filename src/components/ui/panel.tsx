"use client";

import { motion, useDragControls } from "framer-motion";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const WIDE = "(min-width: 768px)";
function useWide(): boolean {
  return useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", listener);
      return () => query.removeEventListener("change", listener);
    },
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
}

/**
 * A sheet from the bottom on a phone, where a thumb can pull it down again, and a panel from the right on a wide screen.
 * It comes and goes with CSS, and Radix waits for the end of that animation. An overlay that stays behind would block the whole page.
 */
export function Panel({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; children: ReactNode }) {
  const wide = useWide();
  const drag = useDragControls();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=closed]:animate-dim-out data-[state=open]:animate-dim-in" />
        <Dialog.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed z-50 flex flex-col text-ink outline-none data-[state=closed]:animate-slide-out data-[state=open]:animate-slide-in",
            "inset-x-0 bottom-0 max-h-[90dvh] [--away:translateY(105%)]",
            "md:inset-x-auto md:inset-y-3 md:right-3 md:max-h-none md:w-[min(27rem,calc(100vw-1.5rem))] md:[--away:translateX(105%)]",
          )}
        >
          <motion.div
            drag={wide ? false : "y"}
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.8 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 600) onOpenChange(false);
            }}
            className="glass glass-thick flex min-h-0 flex-1 flex-col rounded-t-[1.75rem] pb-[env(safe-area-inset-bottom)] md:rounded-3xl md:pb-0"
          >
            <div className="shrink-0 touch-none md:touch-auto" onPointerDown={(event) => !wide && drag.start(event)}>
              <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line-strong md:hidden" />
              <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3 md:px-6 md:pt-6">
                <div>
                  <Dialog.Title className="font-serif text-2xl leading-tight font-medium tracking-[-0.02em]">{title}</Dialog.Title>
                  {description ? <Dialog.Description className="mt-1 text-note text-muted">{description}</Dialog.Description> : null}
                </div>
                <Dialog.Close aria-label="Tutup" className="-mr-1.5 grid size-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-raised-2 hover:text-ink" onPointerDown={(event) => event.stopPropagation()}>
                  <X className="size-[1.125rem]" />
                </Dialog.Close>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-6 md:px-6">{children}</div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
