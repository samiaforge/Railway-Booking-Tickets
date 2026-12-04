import * as React from "react";

import { cn } from "@/lib/utils";

export function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-sm border border-track-mist bg-white px-3 py-2 text-sm text-signal-navy outline-none transition-colors placeholder:text-[#4f636d]/60 focus:border-signal-navy focus:ring-1 focus:ring-signal-navy/15 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}
