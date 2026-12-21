import type { ItemDoc } from "@/lib/docs";
import { FONT_NOTE } from "@/lib/install";

const code = "font-mono text-[13px] leading-[1.6] [font-variant-ligatures:none]";

/** A detail page's reference: every prop the item takes, read from its source file (the same text as its .md page), and what to know before using it. */
export function Reference({ doc }: { doc: ItemDoc }) {
  return (
    <div className="mt-3 grid gap-4 lg:grid-cols-12">
      {doc.props.length > 0 && (
        <dl className="min-w-0 divide-y divide-line border-y border-line lg:col-span-8">
          {doc.props.map((p) => (
            <div key={p.name} className="grid gap-[4px] py-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] sm:gap-2">
              <dt className={`${code} text-ink`}>{p.name}{!p.optional && <span className="font-ui text-[13px] text-ink-2"> (required)</span>}</dt>
              <dd className="min-w-0 text-[14px] leading-[1.6] text-ink-2">
                {p.doc && <p className="text-pretty">{p.doc}</p>}
                <p className={`${code} break-words`}>{p.type}{p.default && p.default.length <= 80 && <span className="font-ui"> · default <span className={code}>{p.default}</span></span>}</p>
              </dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex min-w-0 flex-col gap-1.5 text-[14px] leading-[1.6] text-pretty text-ink-2 lg:col-span-4">
        {doc.notes.filter((n) => n !== FONT_NOTE).map((n) => <p key={n}>{n}</p>)}
        {doc.inherits === "button" && <p>It also takes the usual button attributes: onClick, type, disabled and aria-*.</p>}
        {doc.inherits === "PieceProps" && <p>The settings every animation shares, such as style, colour and speed, are in the panel above.</p>}
      </div>
    </div>
  );
}
