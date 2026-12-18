"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Header link that marks the current section with aria-current and the accent colour. */
export function NavLink({ href, className, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const path = usePathname();
  const current = path === href || (href !== "/" && path.startsWith(href));
  return <Link href={href} aria-current={current ? "page" : undefined} className={cn(className, current && "text-accent! hover:text-accent!")} {...props} />;
}
