import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[var(--color-sepia-soft)]/50 bg-white/60 p-6 shadow-sm backdrop-blur-sm",
        className,
      )}
      {...props}
    />
  );
}
