import { useId } from "react";

/** The logo's shapes, measured from the owner's artwork. src/app/icon.svg and .github/readme/logo.svg repeat them. */
const A = "M563 359H764V447H824V551H878V770H923V857H788V748H539V857H403V770H449V551H503V447H563ZM592 447V551H539V661H788V551H735V447Z";
const BRACKETS = "M378 239H218A46 46 0 0 0 172 285V944A46 46 0 0 0 218 990H378V909H261V320H378ZM947 239H1103A46 46 0 0 1 1149 285V944A46 46 0 0 1 1103 990H947V909H1059V320H947Z";

/**
 * The AsciiUI logo (the owner's design, 2026-12-19): a pixel A in yellow brackets, inside a dashed selection box with a
 * cross at each corner. The box's lines need about 80px of height to read; `compact` leaves it out below that (the
 * header, the favicon). The A and the box are currentColor, the brackets --accent.
 */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <svg viewBox={compact ? "172 239 977 751" : "23 28 1277 1125"} className={className} aria-hidden="true" focusable="false">
      {!compact && (
        <g fill="none" stroke="currentColor">
          <path d="M151 68.5H1171M151 1112.5H1171" strokeWidth="9" strokeDasharray="37 33.14" />
          <path d="M27.5 127V1054M1294.5 127V1054" strokeWidth="9" strokeDasharray="40 33.92" />
          <path d="M47 93Q37 99 33 109M1275 93Q1285 99 1289 109M47 1088Q37 1082 33 1072M1275 1088Q1285 1082 1289 1072" strokeWidth="9" />
          <path d="M57 68H119M88 36V100M1204 68H1266M1235 36V100M57 1112H119M88 1080V1144M1204 1112H1266M1235 1080V1144" strokeWidth="16" strokeLinecap="round" />
        </g>
      )}
      <path className="text-accent" fill="currentColor" d={BRACKETS} />
      <path fill="currentColor" fillRule="evenodd" d={A} />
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
