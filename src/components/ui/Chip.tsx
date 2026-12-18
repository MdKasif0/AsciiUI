import type { ButtonHTMLAttributes, HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const base =
  "inline-flex h-3 items-center rounded-full border px-[10px] text-[13px] whitespace-nowrap transition-colors duration-150";

const idle = "border-line text-ink-2";
const selectedStyles = "border-accent bg-accent text-stage";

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
 * Small sentence-case tag. Pass `onClick` to make it a toggle button
 * (rendered as <button aria-pressed>); `selected` inverts it to ink on stage.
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
          selected ? selectedStyles : cn(idle, "hover:border-ink hover:text-ink active:bg-panel"),
          className,
        )}
        {...rest}
      />
    );
  }

  const { selected = false, className, ...rest } = props as StaticChipProps;
  return <span className={cn(base, selected ? selectedStyles : idle, className)} {...rest} />;
}
