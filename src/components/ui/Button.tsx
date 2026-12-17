import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** Every variant follows the design rules: Instrument Sans, sentence case, square, 1px borders; on/selected inverts to ink on stage. */
type Variant = "primary" | "secondary" | "ghost" | "quiet";
type Size = "sm" | "md" | "lg";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  /** On or selected: inverts to ink on stage. */
  active?: boolean;
};

const base =
  "inline-flex items-center justify-center gap-1 border font-ui text-[14px] leading-none whitespace-nowrap select-none " +
  "transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40 aria-busy:cursor-progress aria-busy:opacity-70";

const sizes: Record<Size, string> = {
  sm: "h-4 px-2",
  md: "h-5 px-3",
  lg: "h-6 px-3 sm:px-4",
};

const variants: Record<Variant, string> = {
  primary: "border-ink bg-ink text-stage hover:bg-stage hover:text-ink active:bg-panel active:text-ink",
  secondary: "border-line bg-panel text-ink hover:border-ink-2 active:bg-stage",
  ghost: "border-transparent bg-transparent text-ink-2 hover:text-ink active:text-ink active:bg-panel",
  quiet: "",
};

const activeStyles = "border-ink bg-ink text-stage hover:bg-ink hover:text-stage";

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
