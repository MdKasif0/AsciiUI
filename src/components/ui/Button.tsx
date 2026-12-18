import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** Every variant follows the design rules: Instrument Sans, sentence case, rounded-sm corners, 1px borders; on/selected inverts to ink on stage. */
type Variant = "primary" | "secondary" | "ghost" | "quiet" | "quiet-primary";
type Size = "sm" | "md" | "lg";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  /** On or selected: inverts to ink on stage. */
  active?: boolean;
};

const base =
  "inline-flex items-center justify-center gap-1 rounded-sm border font-ui text-[14px] leading-none whitespace-nowrap select-none " +
  "transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40 aria-busy:cursor-progress aria-busy:opacity-70";

const sizes: Record<Size, string> = {
  sm: "h-4 px-2",
  md: "h-5 px-3",
  lg: "h-6 px-3 sm:px-4",
};

const variants: Record<Variant, string> = {
  primary: "border-accent bg-accent text-stage hover:bg-accent/85 active:bg-accent/75",
  secondary: "border-line bg-panel text-ink hover:border-ink-2 active:bg-stage",
  ghost: "border-transparent bg-transparent text-ink-2 hover:text-ink active:text-ink active:bg-panel",
  quiet: "",
  "quiet-primary": "",
};

const activeStyles = "border-accent bg-accent text-stage hover:bg-accent hover:text-stage";

/** Buttons joined into one segmented switch: only the outer ends keep their corners. */
export const segment = "-ml-px rounded-none! first:ml-0 first:rounded-l-sm! last:rounded-r-sm!";

export function buttonClasses({
  variant = "secondary",
  size = "md",
  active = false,
  className,
}: Pick<ButtonProps, "variant" | "size" | "active" | "className"> = {}) {
  // quiet: the compact 32px button of the Studio and filters; quiet-primary is the same size in the accent.
  if (variant === "quiet" || variant === "quiet-primary") {
    return cn(
      "inline-flex h-[32px] items-center justify-center gap-1 rounded-sm border px-[12px] font-ui text-[14px] whitespace-nowrap select-none transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40",
      active ? "border-accent bg-accent text-stage" : variant === "quiet-primary" ? "border-accent bg-accent font-medium text-stage hover:bg-accent/85" : "border-line bg-panel text-ink hover:border-ink-2",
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
