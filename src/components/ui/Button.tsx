import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** "quiet" follows the current design rules (Instrument Sans, sentence case, light on dark when on); the rest are the older system. */
type Variant = "primary" | "secondary" | "ghost" | "quiet";
type Size = "sm" | "md" | "lg";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  /** Amber "success / active" state, e.g. right after "Copy prompt". */
  active?: boolean;
};

const base =
  "inline-flex items-center justify-center gap-1 border font-mono label whitespace-nowrap select-none " +
  "transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40 aria-busy:cursor-progress aria-busy:opacity-70";

const sizes: Record<Size, string> = {
  sm: "h-4 px-2",
  md: "h-5 px-3",
  lg: "h-6 px-3 sm:px-4",
};

const variants: Record<Variant, string> = {
  primary: "border-text bg-text text-bg hover:bg-bg hover:text-text active:bg-surface active:text-text",
  secondary: "border-border bg-surface text-text hover:border-text active:bg-bg",
  ghost: "border-transparent bg-transparent text-muted hover:text-text active:text-text active:bg-surface",
  quiet: "",
};

const activeStyles = "border-accent bg-transparent text-accent hover:bg-transparent hover:text-accent";

export function buttonClasses({
  variant = "secondary",
  size = "md",
  active = false,
  className,
}: Pick<ButtonProps, "variant" | "size" | "active" | "className"> = {}) {
  if (variant === "quiet") {
    return cn(
      "inline-flex h-[32px] items-center justify-center gap-1 border px-[12px] font-ui text-[14px] whitespace-nowrap select-none transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40",
      active ? "border-ink bg-ink text-stage" : "border-line bg-panel text-ink hover:border-ink-2",
      className,
    );
  }
  return cn(base, sizes[size], active ? activeStyles : variants[variant], className);
}

export function Button({
  variant,
  size,
  active,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      data-active={active || undefined}
      className={buttonClasses({ variant, size, active, className })}
      {...props}
    />
  );
}
