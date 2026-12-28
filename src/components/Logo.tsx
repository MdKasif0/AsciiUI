import { useId } from "react";
import { cn } from "@/lib/cn";

/** The logo's shape, on the owner's artwork (1254 square), its steps evened out so they stay sharp when small. src/app/icon.svg and .github/readme/logo.svg repeat it. */
const PROMPT = "M128 257H272V313H344V369H416V425H488V481H560V537H632V705H560V761H488V817H416V873H344V929H272V985H128V873H200V817H272V761H344V705H416V649H488V593H416V537H344V481H272V425H200V369H128V257ZM662 826H1131V870H1177V925H1131V966H662V925H616V870H662Z";

/** The AsciiUI logo (the owner's design, 2026-12-29): a terminal prompt in pixels, ">" and "_", in --accent. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="128 257 1049 728" className={cn("text-accent", className)} aria-hidden="true" focusable="false">
      <path fill="currentColor" d={PROMPT} />
    </svg>
  );
}

/**
 * The AsciiUI name in letters: heavy letters with a terminal prompt in the A (a yellow ">" and a "_" cursor),
 * code braces cut into the c, two round yellow dots on the i's, and a dashed selection box inside the U.
 * Letters are currentColor and the cut-outs are holes, so it works on any background; the yellow is --accent.
 */
export function Wordmark({ className }: { className?: string }) {
  const id = useId(), mask = `wordmark-cut-${id}`;
  return (
    <svg viewBox="170 150 1652 360" className={className} aria-hidden="true" focusable="false">
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="170" y="150" width="1652" height="360">
          <rect x="170" y="150" width="1652" height="360" fill="#fff" />
          {/* The prompt's cursor in the A. */}
          <rect x="407" y="325" width="84" height="22" rx="5" fill="#000" />
          {/* Code braces in the c. */}
          <g fill="none" stroke="#000" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round">
            <path d="M940 300C918 300 914 310 914 330V350C914 360 908 366 893 366C908 366 914 372 914 382V402C914 422 918 432 940 432" />
            <path d="M978 300C1000 300 1004 310 1004 330V350C1004 360 1010 366 1025 366C1010 366 1004 372 1004 382V402C1004 422 1000 432 978 432" />
          </g>
        </mask>
      </defs>
      <g mask={`url(#${mask})`} fill="currentColor">
        {/* A */}
        <path d="M178 500 312 172C316 162 322 157 332 157H456C466 157 472 162 476 172L620 500H492L456 415H336L304 500Z" />
        {/* s */}
        <path d="M806 302C782 277 744 266 700 266C641 266 609 291 609 322C609 354 648 362 699 368C760 375 794 386 794 418C794 450 756 466 700 466C655 466 620 452 598 428" fill="none" stroke="currentColor" strokeWidth="70" />
        {/* c, with its mouth open on the right */}
        <path d="M1075 300H1020V395H1075V468C1046 491 1002 502 954 502C885 502 830 441 830 366C830 291 885 230 954 230C1002 230 1046 241 1075 264Z" />
        {/* i i */}
        <rect x="1083" y="260" width="90" height="240" rx="6" />
        <rect x="1188" y="260" width="92" height="240" rx="6" />
        {/* U */}
        <path d="M1293 165Q1293 157 1301 157H1387Q1395 157 1395 165V340A84 84 0 0 0 1563 340V165Q1563 157 1571 157H1660Q1668 157 1668 165V313A187.5 187.5 0 0 1 1293 313Z" />
        {/* I */}
        <rect x="1688" y="157" width="125" height="345" rx="6" />
      </g>
      {/* The dashed selection box in the U, with a cross at each corner. */}
      <g fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round">
        <path d="M1442 278H1522M1442 382H1522M1424 296V364M1540 296V364" strokeDasharray="14 12" />
        <path d="M1414 278H1434M1424 268V288M1530 278H1550M1540 268V288M1414 382H1434M1424 372V392M1530 382H1550M1540 372V392" />
      </g>
      {/* The yellow: the prompt's chevron and the two dots. */}
      <g className="text-accent" fill="currentColor">
        <path d="M341 255 386 292 341 330" fill="none" stroke="currentColor" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="1128" cy="199" r="43" />
        <circle cx="1234" cy="199" r="43" />
      </g>
    </svg>
  );
}
