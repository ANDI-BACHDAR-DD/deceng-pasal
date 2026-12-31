import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 select-none items-center justify-center gap-2 text-center font-semibold transition-[background-color,border-color,color,scale,opacity] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-gold text-[#211700] shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_0.75rem_1.75rem_-0.875rem_rgb(234_179_8/0.8)] hover:bg-[#f5c220]",
        secondary: "border border-line-strong bg-raised text-ink hover:bg-raised-2",
        indigo: "bg-indigo-deep text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25)] hover:bg-[#5d60ec]",
        ghost: "text-muted hover:bg-raised-2 hover:text-ink",
      },
      size: {
        sm: "min-h-9 rounded-[0.625rem] px-3 py-1.5 text-note [&_svg]:size-4",
        md: "min-h-11 rounded-xl px-4 py-2 text-sm [&_svg]:size-[1.125rem]",
        lg: "min-h-12 rounded-[0.875rem] px-5 py-2.5 text-body [&_svg]:size-5",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

export function Button({ className, variant, size, asChild = false, type, ...props }: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot.Root : "button";
  return <Component className={cn(buttonVariants({ variant, size }), className)} {...(asChild ? {} : { type: type ?? "button" })} {...props} />;
}
