import type { ButtonHTMLAttributes, HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const base =
  "inline-flex h-3 items-center border px-1 label whitespace-nowrap transition-colors duration-150";

const idle = "border-border text-muted";
const selectedStyles = "border-accent text-accent";

type StaticChipProps = HTMLAttributes<HTMLSpanElement> & {
  selected?: boolean;
  onClick?: undefined;
};

type ToggleChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
  onClick: ButtonHTMLAttributes<HTMLButtonElement>["onClick"];
};

export type ChipProps = StaticChipProps | ToggleChipProps;

/**
 * Small uppercase tag. Pass `onClick` to make it a toggle button
 * (rendered as <button aria-pressed>); `selected` turns it amber.
 */
export function Chip(props: ChipProps) {
  if (props.onClick) {
    const { selected = false, className, type = "button", ...rest } = props as ToggleChipProps;
    return (
      <button
        type={type}
        aria-pressed={selected}
        className={cn(
          base,
          selected ? selectedStyles : cn(idle, "hover:border-text hover:text-text active:bg-surface"),
          className,
        )}
        {...rest}
      />
    );
  }

  const { selected = false, className, ...rest } = props as StaticChipProps;
  return <span className={cn(base, selected ? selectedStyles : idle, className)} {...rest} />;
}
