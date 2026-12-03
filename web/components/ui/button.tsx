import * as React from "react";

import { cn } from "@/lib/utils";

type ButtonVariant = "default" | "outline" | "ghost";
type ButtonSize = "default" | "sm";

type ButtonProps = React.ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

type ButtonClassOptions = {
  className?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const variantClasses = {
  default:
    "border border-[#f2ce2e] bg-[#f2ce2e] text-signal-navy hover:border-[#e4bf22] hover:bg-[#e4bf22]",
  outline:
    "border border-track-mist bg-white text-signal-navy hover:bg-[#eef3f0]",
  ghost:
    "border border-transparent bg-transparent text-muted hover:bg-[#eef3f0] hover:text-signal-navy",
};

const sizeClasses = {
  default: "h-10 px-4 text-sm",
  sm: "h-9 px-3 text-sm",
};

export function buttonClasses({
  className,
  variant = "default",
  size = "default",
}: ButtonClassOptions = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-60",
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export function Button({
  className,
  variant = "default",
  size = "default",
  type = "button",
  ...props
}: ButtonProps) {
  return <button type={type} className={buttonClasses({ className, variant, size })} {...props} />;
}
