"use client";

import type { ReactNode } from "react";
import BarChart from "@/ascii/bar-chart";
import { CATEGORIES, META } from "@/ascii/meta";
import { STYLE_NAMES } from "@/animations/catalog";
import { PIECES } from "@/animations/registry";
import { TEMPLATES } from "@/lib/templates";
import { FONTS } from "@/tools/fonts";

const count = (keys: string[]) => Object.entries(Object.groupBy(keys, (k) => k)).map(([label, all]) => ({ label, value: all!.length })).sort((a, b) => b.value - a.value);

function Chart({ title, total, data, children }: { title: string; total: number; data: { label: string; value: number }[]; children?: ReactNode }) {
  return (
    <section>
      <h2 className="heading text-[40px] leading-[1]"><span className="text-accent">{total}</span> {title}</h2>
      <BarChart title={title} data={data} width={20} labelWidth={24} className="mt-4 text-[20px]" />
      {children}
    </section>
  );
}

/** What is in the library, counted from the sources and drawn with the library's own Bar chart. */
function Charts() {
  return (
    <div data-shot="charts" className="grid items-start bg-stage text-ink" style={{ width: 1280, padding: "48px 56px 52px", gridTemplateColumns: "auto auto", justifyContent: "space-between" }}>
      <Chart title="components" total={META.length} data={count(META.map((m) => CATEGORIES[m.category]))} />
      <Chart title="animations" total={PIECES.length} data={count(PIECES.map((p) => p.meta.job))}>
        <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-line pt-3">
          {([[TEMPLATES.length, "page templates"], [STYLE_NAMES.length, "glyph styles"], [FONTS.length, "text styles"]] as const).map(([n, label]) => (
            <div key={label} className="flex flex-col-reverse gap-1"><dt className="font-mono text-[16px] text-ink-2">{label}</dt><dd className="heading text-[52px] leading-[1]">{n}</dd></div>
          ))}
        </dl>
      </Chart>
    </div>
  );
}

export function Readme() {
  return <Charts />;
}
