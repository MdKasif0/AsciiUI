"use client";

import { useMemo } from "react";
import { lazyPiece, type PieceMeta } from "@/animations/catalog";
import { cardGrid, leads } from "@/components/library/Shell";
import { PieceCard } from "./PieceCard";

/** Pieces as cards, the first one large. For pages built on the server, which can hand over a piece's data but not its code. */
export function PieceGrid({ entries }: { entries: { meta: PieceMeta; defaults: Record<string, unknown> }[] }) {
  const pieces = useMemo(() => entries.map(lazyPiece), [entries]);
  return <div className={cardGrid}>{pieces.map((p, i) => <PieceCard key={p.meta.slug} piece={p} style="" priority={i < 3} lead={!i && leads(pieces.length)} />)}</div>;
}
