"use client";
// Site only, never copied into a user's project: wrappers that feed a live data component on its detail page and card,
// the way a visitor's own app would (through its ref or hook). The component itself is the same file the prompt
// carries. Feeds are seeded, stop while paused and never start under reduced motion, so baselines stay still.
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import type { LatencySpreadHandle, LatencySpreadProps } from "@/ascii/latency-spread";
import ProcessMonitor, { useDemoSystem, type ProcessMonitorProps } from "@/ascii/process-monitor";
import type { LogStreamHandle, LogStreamProps } from "@/ascii/log-stream";
import type { FlowMapProps } from "@/ascii/flow-map";
import type { StepperProps } from "@/ascii/stepper";
import ToastStack, { useToast, type ToastStackProps } from "@/ascii/toast-stack";
import type { HoldButtonProps } from "@/ascii/hold-button";
import type { PricingCardProps } from "@/ascii/pricing-card";
import type { LineChartProps } from "@/ascii/line-chart";
import type { CommandPaletteProps } from "@/ascii/command-palette";
import type { ChatMessage, ChatThreadProps } from "@/ascii/chat-thread";
import type { AccordionProps } from "@/ascii/accordion";
import type { CodeInputProps } from "@/ascii/code-input";
import type { DatePickerProps, DateRange } from "@/ascii/date-picker";
import type { DropFile, DropZoneProps } from "@/ascii/drop-zone";
import type { TextFieldProps } from "@/ascii/text-field";
import type { SelectMenuProps } from "@/ascii/select-menu";
import type { RangeSliderProps } from "@/ascii/range-slider";
import type { ToggleSwitchProps } from "@/ascii/toggle-switch";
import type { TabsProps } from "@/ascii/tabs";
import type { ModalDialogProps } from "@/ascii/modal-dialog";
import type { AudioPlayerProps } from "@/ascii/audio-player";
import type { DataTableProps } from "@/ascii/data-table";
import type { DonutChartProps } from "@/ascii/donut-chart";
import type { ReceiptProps } from "@/ascii/receipt";
import type { SignaturePadProps } from "@/ascii/signature-pad";
import type { StarRatingProps } from "@/ascii/star-rating";
import type { TagInputProps } from "@/ascii/tag-input";
import type { KanbanBoardProps } from "@/ascii/kanban-board";
import type { GanttChartProps } from "@/ascii/gantt-chart";
import type { CohortGridProps } from "@/ascii/cohort-grid";
import type { ColorPickerProps } from "@/ascii/color-picker";
import type { AvailabilityGridProps, Hours } from "@/ascii/availability-grid";
import type { PasswordFieldProps } from "@/ascii/password-field";
import type { PaymentCardProps } from "@/ascii/payment-card";
import type { JsonViewerProps } from "@/ascii/json-viewer";
import type { CalloutTipProps } from "@/ascii/callout-tip";
import type { WeatherCardProps } from "@/ascii/weather-card";
import type { WaterfallChartProps } from "@/ascii/waterfall-chart";
import type { SankeyChartProps } from "@/ascii/sankey-chart";
import type { TreemapProps } from "@/ascii/treemap";
import type { ScheduleBuilderProps } from "@/ascii/schedule-builder";
import type { PollProps } from "@/ascii/poll";
import type { SlideButtonProps } from "@/ascii/slide-button";
import type { PageRulerProps } from "@/ascii/page-ruler";
import type { CompareSliderProps } from "@/ascii/compare-slider";
import type { SlopeChartProps } from "@/ascii/slope-chart";
import { LATENCY_SERVICES, latencySample, logLine, visits } from "./component-examples";
import { part } from "./load-component";

// Each component loads by itself (see load-component.ts), so a page with one of them does not carry the rest.
const LatencySpread = part<LatencySpreadProps>("latency-spread");
const LogStream = part<LogStreamProps>("log-stream");
const FlowMap = part<FlowMapProps>("flow-map");
const Stepper = part<StepperProps>("stepper");
const HoldButton = part<HoldButtonProps>("hold-button");
const PricingCard = part<PricingCardProps>("pricing-card");
const LineChart = part<LineChartProps>("line-chart");
const CommandPalette = part<CommandPaletteProps>("command-palette");
const ChatThread = part<ChatThreadProps>("chat-thread");
const Accordion = part<AccordionProps>("accordion");
const CodeInput = part<CodeInputProps>("code-input");
const DatePicker = part<DatePickerProps>("date-picker");
const DropZone = part<DropZoneProps>("drop-zone");
const TextField = part<TextFieldProps>("text-field");
const SelectMenu = part<SelectMenuProps>("select-menu");
const RangeSlider = part<RangeSliderProps>("range-slider");
const ToggleSwitch = part<ToggleSwitchProps>("toggle-switch");
const Tabs = part<TabsProps>("tabs");
const ModalDialog = part<ModalDialogProps>("modal-dialog");
const AudioPlayer = part<AudioPlayerProps>("audio-player");
const DataTable = part<DataTableProps>("data-table");
const DonutChart = part<DonutChartProps>("donut-chart");
const Receipt = part<ReceiptProps>("receipt");
const SignaturePad = part<SignaturePadProps>("signature-pad");
const StarRating = part<StarRatingProps>("star-rating");
const TagInput = part<TagInputProps>("tag-input");
const KanbanBoard = part<KanbanBoardProps>("kanban-board");
const GanttChart = part<GanttChartProps>("gantt-chart");
const CohortGrid = part<CohortGridProps>("cohort-grid");
const ColorPicker = part<ColorPickerProps>("color-picker");
const AvailabilityGrid = part<AvailabilityGridProps>("availability-grid");
const PasswordField = part<PasswordFieldProps>("password-field");
const PaymentCard = part<PaymentCardProps>("payment-card");
const JsonViewer = part<JsonViewerProps>("json-viewer");
const CalloutTip = part<CalloutTipProps>("callout-tip");
const WeatherCard = part<WeatherCardProps>("weather-card");
const WaterfallChart = part<WaterfallChartProps>("waterfall-chart");
const SankeyChart = part<SankeyChartProps>("sankey-chart");
const Treemap = part<TreemapProps>("treemap");
const ScheduleBuilder = part<ScheduleBuilderProps>("schedule-builder");
const Poll = part<PollProps>("poll");
const SlideButton = part<SlideButtonProps>("slide-button");
const PageRuler = part<PageRulerProps>("page-ruler");
const CompareSlider = part<CompareSliderProps>("compare-slider");
const SlopeChart = part<SlopeChartProps>("slope-chart");

type Base = { color?: string; className?: string; speed?: number; paused?: boolean };
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Runs `step(i)` every `ms` (scaled by speed) while playing. */
function useFeed(step: (i: number) => void, ms: number, paused = false, speed = 1) {
  const fn = useRef(step), count = useRef(0);
  useEffect(() => { fn.current = step; });
  useEffect(() => {
    if (paused || still()) return;
    const id = setInterval(() => fn.current(count.current++), ms / Math.max(0.1, speed));
    return () => clearInterval(id);
  }, [paused, speed, ms]);
}

function LatencyPreview(props: LatencySpreadProps & Base) {
  const ref = useRef<LatencySpreadHandle>(null);
  useFeed((i) => { const n = (i * 7 + (i >> 2)) % LATENCY_SERVICES.length; ref.current?.push(LATENCY_SERVICES[n][0], latencySample(n, 400 + i)); }, 140, props.paused, props.speed);
  return <LatencySpread ref={ref} {...props} />;
}

/** The component's own demo hook, standing in for a visitor's metrics. */
function ProcessPreview(props: ProcessMonitorProps & Base) {
  return <ProcessMonitor {...props} {...useDemoSystem(7)} />;
}

function LogPreview(props: LogStreamProps & Base) {
  const ref = useRef<LogStreamHandle>(null);
  useFeed((i) => ref.current?.push(logLine(40 + i)), 1000, props.paused, props.speed);
  return <LogStream ref={ref} {...props} />;
}

/** Flips Search between down and ok every 6 s, the way a status feed would, so the border flash shows. */
function FlowPreview(props: FlowMapProps & Base) {
  const [up, setUp] = useState(false);
  useFeed(() => setUp((u) => !u), 6000, props.paused, props.speed);
  const nodes = props.nodes?.map((n) => (n.id === "search" ? { ...n, status: up ? ("ok" as const) : ("down" as const) } : n));
  return <FlowMap {...props} nodes={nodes} />;
}

/** Moves the current step along every 2.5 s, as a real setup flow would, so the line's fill shows. */
function StepperPreview(props: StepperProps & Base) {
  const [at, setAt] = useState(2), steps = props.steps ?? [];
  useFeed(() => setAt((a) => (a + 1) % (steps.length + 1)), 2500, props.paused, props.speed);
  return <Stepper {...props} steps={steps.map((s, i) => ({ ...s, status: i < at ? "done" : i === at ? "current" : "todo" }))} />;
}

/** Sample toasts (sample data): three at first, staying put under reduced motion, then one every 2.5 s. */
const TOASTS = [
  { title: "Saved", body: "Your changes are live.", tone: "success" as const },
  { title: "Invite sent", body: "We emailed sam@example.com a link to join.", tone: "info" as const },
  { title: "Storage almost full", body: "You have used 92% of 10 GB.", tone: "warn" as const },
  { title: "Deploy failed", body: "Build step exited with code 1.", tone: "error" as const },
];
function ToastPreview(props: ToastStackProps & Base) {
  const { toast, dismiss } = useToast();
  useEffect(() => {
    dismiss();
    TOASTS.slice(0, 3).forEach((t) => toast({ ...t, duration: still() ? 0 : 6000 }));
    return () => dismiss();
  }, [toast, dismiss]);
  useFeed((i) => toast({ ...TOASTS[(i + 3) % TOASTS.length], duration: 6000 }), 2500, props.paused, props.speed);
  return <ToastStack {...props} />;
}

/** Plays a demo until the visitor touches the component: from then on it is theirs. */
function Demo({ onTake, children, wide = true }: { onTake: () => void; children: ReactNode; wide?: boolean }) {
  return <div className={wide ? undefined : "inline-block"} onPointerDownCapture={onTake} onFocusCapture={onTake} onDragEnterCapture={onTake}>{children}</div>;
}

/** Holds it a little and lets go, then holds it to the end. */
function HoldPreview(props: HoldButtonProps & Base) {
  const [taken, setTaken] = useState(false), [step, setStep] = useState(0);
  useFeed((i) => setStep(i), 200, taken || props.paused, props.speed);
  const s = step % 32, held = !taken && ((s >= 2 && s < 6) || (s >= 12 && s < 21));
  return <Demo wide={false} onTake={() => setTaken(true)}><HoldButton {...props} held={held} /></Demo>;
}

/** Walks through the plans, switching the billing on each round. */
function PricingPreview(props: PricingCardProps & Base) {
  const [taken, setTaken] = useState(false), [step, setStep] = useState({ plan: 1, billing: "monthly" as "monthly" | "yearly" });
  useFeed((i) => setStep((s) => (i % 4 === 1 ? { ...s, billing: s.billing === "monthly" ? "yearly" : "monthly" } : { ...s, plan: (s.plan + 1) % 3 })), 1900, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><PricingCard {...props} {...step} onPlanChange={(plan) => setStep((s) => ({ ...s, plan }))} onBillingChange={(billing) => setStep((s) => ({ ...s, billing }))} /></Demo>;
}

/** A new day arrives every 0.9 s, the way a live dashboard would feed it. It waits while someone reads it. */
function LinePreview(props: LineChartProps & Base) {
  const [from, setFrom] = useState(0), [reading, setReading] = useState(false);
  useFeed(() => setFrom((f) => (f + 1) % 60), 900, reading || props.paused, props.speed);
  return <div onPointerEnter={() => setReading(true)} onPointerLeave={() => setReading(false)} onFocus={() => setReading(true)} onBlur={() => setReading(false)}><LineChart {...props} {...visits(from)} /></div>;
}

/** Types "deploy", looks down the matches, clears it. */
function CommandPreview(props: CommandPaletteProps & Base) {
  const [taken, setTaken] = useState(false), [query, setQuery] = useState("");
  useFeed((i) => { const s = i % 30, word = "deploy"; setQuery(s < 6 ? "" : s < 6 + word.length ? word.slice(0, s - 5) : s < 24 ? word : word.slice(0, Math.max(0, 29 - s))); }, 170, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><CommandPalette {...props} query={query} onQueryChange={setQuery} /></Demo>;
}

/** Plays the sample conversation as an app would stream it; what a visitor sends gets a plain, honest reply. */
function ChatPreview(props: ChatThreadProps & Base) {
  const all = props.messages ?? [], [step, setStep] = useState(99), [own, setOwn] = useState<ChatMessage[]>([]);
  useFeed((i) => setStep(i % 26), 420, own.length > 0 || props.paused, props.speed);
  const shown: ChatMessage[] = own.length || step >= 26 ? [...all, ...own]
    : [all[0], ...(step >= 3 ? [{ ...all[1], status: step < 6 ? "running" as const : "done" as const }] : []), ...(step >= 6 ? [{ ...all[2], status: step < 9 ? "running" as const : "done" as const }] : []), ...(step >= 9 ? [all[3]] : [])];
  return <ChatThread {...props} messages={shown} busy={!own.length && step < 9} onSend={(text) => setOwn((o) => [...o, { id: `u${o.length}`, role: "user", text }, { id: `r${o.length}`, role: "assistant", text: "This is a preview, so nobody is answering. In your app, send the text to your model from onSend and stream its reply into messages." }])} />;
}

/** Opens the next question every 2.8 s. */
function AccordionPreview(props: AccordionProps & Base) {
  const [taken, setTaken] = useState(false), [open, setOpen] = useState<number[]>(props.defaultOpen ?? []);
  useFeed(() => setOpen((o) => [((o[0] ?? -1) + 1) % (props.items?.length ?? 1)]), 2800, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><Accordion {...props} open={open} onOpenChange={setOpen} /></Demo>;
}

/** Types a code, checks it, and is right one time and wrong the next. A visitor's own code is always accepted. */
function CodePreview(props: CodeInputProps & Base) {
  const [taken, setTaken] = useState(false), [step, setStep] = useState(-1), [mine, setMine] = useState("");
  useFeed((i) => setStep(i), 260, taken || props.paused, props.speed);
  const s = step % 32, wrong = Math.floor(step / 32) % 2 === 1, code = wrong ? "407193" : "407192";
  if (taken) return <CodeInput {...props} value={mine} onChange={setMine} status={mine.length === 6 ? "ok" : "idle"} message={mine.length === 6 ? "This preview accepts any code" : undefined} />;
  const demo = step < 0 ? {} : { value: code.slice(0, Math.max(0, s - 1)), status: s < 9 ? "idle" as const : s < 18 ? "checking" as const : wrong ? "error" as const : "ok" as const };
  return <Demo onTake={() => setTaken(true)}><CodeInput {...props} {...demo} /></Demo>;
}

/** Picks another stretch every 1.8 s, as a visitor would; the component runs its line there. */
function DatePreview(props: DatePickerProps & Base) {
  const [taken, setTaken] = useState(false), [value, setValue] = useState<DateRange>(props.defaultValue ?? {});
  useFeed((i) => { const [a, b] = [[16, 27], [3, 11], [9, 10], [9, 22], [16, 23]][i % 5], day = (d: number) => `2026-12-${String(d).padStart(2, "0")}`; setValue({ from: day(a), to: day(b) }); }, 1800, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><DatePicker {...props} value={value} onChange={setValue} /></Demo>;
}

/** Uploads the sample files; a visitor's own files are only listed, never sent or given made-up progress. */
function DropPreview(props: DropZoneProps & Base) {
  const [step, setStep] = useState(-1), [mine, setMine] = useState<DropFile[] | null>(null);
  useFeed((i) => setStep(i), 120, mine !== null || props.paused, props.speed);
  const s = step % 90, at = (from: number, k: number) => Math.max(0, Math.min(1, (s - from) / k)), rows = props.files ?? [];
  const demo: DropFile[] | undefined = step < 0 ? rows : [at(16, 22), at(20, 46)].map((p, i) => ({ ...rows[i], progress: p, status: p >= 1 ? "done" : "uploading" }));
  return <DropZone {...props} over={!mine && step >= 0 && s < 12} files={mine ?? demo} onFiles={(f) => setMine((m) => [...(m ?? []), ...f.map((x): DropFile => ({ name: x.name, size: x.size, status: "ready" }))])} onRemove={mine ? (_, i) => setMine((m) => (m ?? []).filter((_, j) => j !== i)) : undefined} />;
}

/** Fills in an address, gets it wrong once, then a password that grows stronger. */
function FieldPreview(props: TextFieldProps & Base) {
  const [taken, setTaken] = useState(false), [step, setStep] = useState(-1);
  useFeed((i) => setStep(i), 110, taken || props.paused, props.speed);
  const s = step % 120, type = (word: string, from: number) => word.slice(0, Math.max(0, s - from));
  if (taken) return <TextField {...props} value={undefined} ok={undefined} defaultValue="" hint="Try it: this preview sends nothing" />;
  const demo: TextFieldProps = step < 0 ? {} : s < 62
    ? { value: s < 34 ? type("sam@example", 8) : "sam@example" + ".com".slice(0, Math.max(0, s - 38)), active: s > 3 && s < 48, ok: s > 48 ? "That address looks right" : undefined, error: s > 26 && s < 39 ? "The end is missing, like .com" : undefined, hint: "We only use it to sign you in" }
    : { label: "New password", type: "password", value: type("tide-lamp-42-Orchard", 70), active: s > 65 && s < 112, ok: undefined, strength: true, hint: "Longer is stronger" };
  return <Demo onTake={() => setTaken(true)}><TextField {...props} {...demo} /></Demo>;
}

/** Opens the list, looks down it, closes it. */
function SelectPreview(props: SelectMenuProps & Base) {
  const [taken, setTaken] = useState(false), [step, setStep] = useState(-1), [open, setOpen] = useState(true), [value, setValue] = useState(props.defaultValue);
  useFeed((i) => { setStep(i); setValue(["fra", "tyo", "lon", "iad"][Math.floor((i + 8) / 12) % 4]); }, 320, taken || props.paused, props.speed);
  const out = taken ? open : step < 0 || (step % 12 > 1 && step % 12 < 10);
  return <div style={{ height: "18em" }}><Demo onTake={() => { if (!taken) setOpen(out); setTaken(true); }}><SelectMenu {...props} open={out} onOpenChange={setOpen} value={value} onChange={setValue} /></Demo></div>;
}

/** Draws the range in and out, easing between a few pairs. */
function RangePreview(props: RangeSliderProps & Base) {
  const [taken, setTaken] = useState(false), [value, setValue] = useState(props.defaultValue as [number, number]);
  useFeed((i) => setValue(([a, b]) => { const [x, y] = [[40, 160], [150, 330], [90, 240], [60, 380]][Math.floor(i / 26) % 4], go = (v: number, to: number) => v + Math.sign(to - v) * Math.min(Math.abs(to - v), Math.max(10, Math.round(Math.abs(to - v) / 60) * 10)); return [go(a, x), go(b, y)]; }), 70, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><RangeSlider {...props} value={value} onChange={(v) => setValue(v as [number, number])} /></Demo>;
}

/** Turns itself off and on again. */
function TogglePreview(props: ToggleSwitchProps & Base) {
  const [taken, setTaken] = useState(false), [on, setOn] = useState(true);
  useFeed((i) => setOn(i % 3 !== 0), 1300, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><ToggleSwitch {...props} checked={on} onChange={setOn} /></Demo>;
}

/** Walks through the tabs, with one long jump. */
function TabsPreview(props: TabsProps & Base) {
  const [taken, setTaken] = useState(false), [at, setAt] = useState(0);
  useFeed((i) => setAt([1, 2, 3, 0][i % 4]), 1900, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><Tabs {...props} index={at} onIndexChange={setAt} /></Demo>;
}

/** Opens, waits, closes, and opens again; its buttons close it for real. */
function ModalPreview(props: ModalDialogProps & Base) {
  const [open, setOpen] = useState(true);
  useFeed((i) => setOpen(i % 6 !== 4), 700, props.paused, props.speed);
  return <div style={{ height: "14em", width: "52ch", fontFamily: "var(--font-mono)" }}><ModalDialog {...props} open={open} onClose={() => setOpen(false)} /></div>;
}

/** Runs silently along the wave, then hands over the real player, which makes a sound only when play is pressed. */
function AudioPreview(props: AudioPlayerProps & Base) {
  const [taken, setTaken] = useState(false), [time, setTime] = useState(-1), { paused, speed, ...rest } = props;
  useFeed(() => setTime((t) => ((t < 0 ? 7 : t) + 0.1) % 24), 60, taken || paused, speed);
  return <div onPointerEnter={() => setTaken(true)} onFocus={() => setTaken(true)}>{taken || time < 0 ? <AudioPlayer {...rest} /> : <AudioPlayer {...rest} time={time} playing={!paused} />}</div>;
}

/** Sorts by one column after another, so the rows can be seen to slide. */
function TablePreview(props: DataTableProps & Base) {
  const [taken, setTaken] = useState(false), [sort, setSort] = useState(props.defaultSort ?? "");
  useFeed((i) => setSort(["due", "-state", "amount", "id", "-amount"][i % 5]), 1500, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><DataTable {...props} sort={sort} onSortChange={setSort} /></Demo>;
}

/** Reads each part out in turn, until someone points at it. */
function DonutPreview(props: DonutChartProps & Base) {
  const [step, setStep] = useState(-1), [reading, setReading] = useState(false), n = props.data?.length ?? 1;
  useFeed((i) => setStep(i), 1300, reading || props.paused, props.speed);
  return <div onPointerEnter={() => setReading(true)} onPointerLeave={() => setReading(false)}><DonutChart {...props} active={reading || step < 1 || step % (n + 1) === 0 ? undefined : (step % (n + 1)) - 1} /></div>;
}

/** Prints, rests, and prints again. */
function ReceiptPreview(props: ReceiptProps & Base) {
  const [round, setRound] = useState(0);
  useFeed(() => setRound((r) => r + 1), 5200, props.paused, props.speed);
  return <Receipt key={round} {...props} />;
}

/** Signs, rests, and signs again, until someone takes the pen. */
function SignaturePreview(props: SignaturePadProps & Base) {
  const [round, setRound] = useState(0), [taken, setTaken] = useState(false);
  useFeed(() => setRound((r) => r + 1), 5000, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><SignaturePad key={round} {...props} /></Demo>;
}

/** Someone thinks about how many stars, until a visitor gives their own. */
function StarPreview({ counts, ...props }: StarRatingProps & Base) {
  const [value, setValue] = useState(4), [taken, setTaken] = useState(false);
  useFeed((i) => setValue([4.5, 5, 3, 3.5, 4][i % 5]), 1500, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><StarRating {...props} counts={counts} value={value} onChange={setValue} /></Demo>;
}

/** Types a tag, sets it, and takes one away again. */
function TagPreview({ defaultValue = [], ...props }: TagInputProps & Base) {
  const [tags, setTags] = useState(defaultValue), [text, setText] = useState(""), [taken, setTaken] = useState(false);
  useFeed((i) => {
    const s = i % 24, word = "kiln";
    if (s < 3) setText(word.slice(0, s + 1));
    else if (s === 6) { setTags([...defaultValue, word]); setText(""); }
    else if (s > 9 && s < 13) setText("raku".slice(0, s - 9));
    else if (s === 15) { setTags([...defaultValue, word, "raku"]); setText(""); }
    else if (s === 19) setTags([...defaultValue, word]);
    else if (s === 21) setTags(defaultValue);
  }, 260, taken || props.paused, props.speed);
  return <Demo onTake={() => { setTaken(true); setText(""); }}><TagInput {...props} value={tags} onChange={setTags} text={text} onTextChange={setText} /></Demo>;
}

/** Moves one card along at a time, so the others can be seen making room. */
function KanbanPreview({ defaultCards = [], ...props }: KanbanBoardProps & Base) {
  const [cards, setCards] = useState(defaultCards), [taken, setTaken] = useState(false);
  useFeed((i) => setCards((list) => {
    const [id, column] = [["pipe", "done"], ["top", "doing"], ["pipe", "doing"], ["top", "next"]][i % 4], card = list.find((c) => c.id === id);
    if (!card) return list;
    const rest = list.filter((c) => c.id !== id), first = rest.findIndex((c) => c.column === column);
    return [...rest.slice(0, first), { ...card, column }, ...rest.slice(first)];
  }), 1800, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><KanbanBoard {...props} cards={cards} onChange={setCards} /></Demo>;
}

/** Follows one task after another, until someone points at the plan. */
function GanttPreview(props: GanttChartProps & Base) {
  const [step, setStep] = useState(-1), [reading, setReading] = useState(false), list = props.tasks ?? [];
  useFeed((i) => setStep(i), 1700, reading || props.paused, props.speed);
  return <div onPointerEnter={() => setReading(true)} onPointerLeave={() => setReading(false)} onFocus={() => setReading(true)}><GanttChart {...props} active={reading || step < 1 ? undefined : list[(step * 3) % list.length]?.id} /></div>;
}

/** Reads a few cells out, until someone points at the grid. */
function CohortPreview(props: CohortGridProps & Base) {
  const [step, setStep] = useState(-1), [reading, setReading] = useState(false), cells: [number, number][] = [[0, 4], [1, 5], [3, 3], [4, 1], [2, 6], [6, 1]];
  useFeed((i) => setStep(i), 1500, reading || props.paused, props.speed);
  return <div onPointerEnter={() => setReading(true)} onPointerLeave={() => setReading(false)} onFocus={() => setReading(true)}><CohortGrid {...props} active={reading || step < 1 ? undefined : cells[step % cells.length]} /></div>;
}

/** Tries a few colours, one a second, until a visitor picks their own. */
function ColorPreview({ defaultValue, ...props }: ColorPickerProps & Base) {
  const [value, setValue] = useState(defaultValue ?? "#5E9BFF"), [taken, setTaken] = useState(false);
  useFeed((i) => setValue(["#2F81F7", "#7B5CE0", "#D9569B", "#C9462C", "#D98E04", "#3E9B4F", "#149AA6", "#5E9BFF"][i % 8]), 1500, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><ColorPicker {...props} value={value} onChange={setValue} /></Demo>;
}

/** Stretches Saturday and opens Sunday a little, then takes it back. */
function HoursPreview({ defaultValue = [], ...props }: AvailabilityGridProps & Base) {
  const [hours, setHours] = useState<Hours>(defaultValue), [taken, setTaken] = useState(false);
  useFeed((i) => {
    const s = i % 26, next = [...defaultValue];
    if (s > 3) next[5] = [[10, 14 + Math.min(3, (Math.min(s, 9) - 3) * 0.5)]];
    if (s > 11) next[6] = [[11, 11.5 + Math.min(3.5, (s - 12) * 0.5)]];
    setHours(s > 22 ? defaultValue : next);
  }, 170, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><AvailabilityGrid {...props} value={hours} onChange={setHours} /></Demo>;
}

/** Types a weak password, then a strong one, so the key can be seen being cut. */
function PasswordPreview({ defaultValue = "", ...props }: PasswordFieldProps & Base) {
  const [text, setText] = useState(defaultValue), [taken, setTaken] = useState(false);
  useFeed((i) => {
    const weak = "dragon1987", s = (i + 30) % 64;
    setText(s < 12 ? weak.slice(0, s) : s < 24 ? weak : s < 26 ? "" : defaultValue.slice(0, s - 25));
  }, 130, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><PasswordField {...props} reveal={taken ? undefined : true} value={text} onChange={setText} /></Demo>;
}

/** Fills the card in, a field at a time, with a number made for tests. */
function PaymentPreview({ value = {}, ...props }: PaymentCardProps & Base) {
  const [n, setN] = useState(99), [taken, setTaken] = useState(false), part = (s = "", from = 0) => s.slice(0, Math.max(0, n - from));
  useFeed((i) => setN((i + 44) % 60), 110, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}>{taken ? <PaymentCard {...props} /> : <PaymentCard {...props} value={{ number: part(value.number), name: part(value.name, 17), expiry: part(value.expiry, 27), cvc: part(value.cvc, 33) }} />}</Demo>;
}

/** Walks a few rows, until someone chooses their own. */
function JsonPreview({ active, ...props }: JsonViewerProps & Base) {
  const [step, setStep] = useState(-1), [taken, setTaken] = useState(false), rows = [active, "order.placed", "order.customer", "order.items", "order.total"];
  useFeed((i) => setStep(i), 1500, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><JsonViewer {...props} depth={2} active={taken ? undefined : rows[Math.max(0, step) % rows.length]} /></Demo>;
}

/** Three words in a sentence with notes on them. They open in turn until someone points at one. */
function CalloutPreview({ color, className, ...props }: CalloutTipProps & Base) {
  const [step, setStep] = useState(0), [taken, setTaken] = useState(false), look = { palette: props.palette, speed: props.speed, paused: props.paused, width: props.width };
  useFeed((i) => setStep(i % 6), 1300, taken || props.paused, props.speed);
  const open = (k: number) => (taken ? undefined : step === k * 2);
  return (
    <div className={className} style={{ color, padding: "9em 0 1em", width: "min(52ch, 100%)", lineHeight: 2, whiteSpace: "normal" }} onPointerEnter={() => setTaken(true)} onFocusCapture={() => setTaken(true)}>
      {"Search answers in 180 ms at the "}<CalloutTip key={`a${taken}`} {...props} open={open(0)}>p95</CalloutTip>{", from an "}
      <CalloutTip key={`b${taken}`} {...look} open={open(1)} title="edge cache" note="Copies of your pages, kept in cities near your readers.">edge cache</CalloutTip>{" with a "}
      <CalloutTip key={`c${taken}`} {...look} open={open(2)} title="TTL" note="Time to live: how long a copy may be used before it is fetched again." facts={[["Pages", "5 min"], ["Images", "1 year"]]}>TTL</CalloutTip>{" of five minutes."}
    </div>
  );
}

/** One sky after another. */
function WeatherPreview(props: WeatherCardProps & Base) {
  const [step, setStep] = useState(0), sky = (["partly", "rain", "clear", "snow", "storm", "fog", "clear"] as const)[step % 7];
  useFeed((i) => setStep(i + 1), 4200, props.paused, props.speed);
  return <WeatherCard {...props} sky={sky} night={step % 7 === 6} now={[19, 14, 26, -3, 17, 9, 12][step % 7]} />;
}

/** Reads the steps out one by one, until someone points at the chart. */
function WaterfallPreview(props: WaterfallChartProps & Base) {
  const [step, setStep] = useState(-1), [reading, setReading] = useState(false);
  useFeed((i) => setStep(i), 1400, reading || props.paused, props.speed);
  return <div onPointerEnter={() => setReading(true)} onPointerLeave={() => setReading(false)} onFocus={() => setReading(true)}><WaterfallChart {...props} active={reading || step < 1 ? undefined : (step - 1) % (props.steps?.length ?? 1)} /></div>;
}

/** Follows the money from a few places, until someone points at one. */
function SankeyPreview(props: SankeyChartProps & Base) {
  const [step, setStep] = useState(-1), [reading, setReading] = useState(false), places = ["Classes", null, "Materials", null, "Wages", null, "Shop", null];
  useFeed((i) => setStep(i), 1500, reading || props.paused, props.speed);
  return <div onPointerEnter={() => setReading(true)} onPointerLeave={() => setReading(false)} onFocus={() => setReading(true)}><SankeyChart {...props} active={reading || step < 1 ? undefined : places[(step - 1) % places.length]} /></div>;
}

/** Goes into the photos and back out, until someone presses a tile. */
function TreemapPreview(props: TreemapProps & Base) {
  const [path, setPath] = useState<string[]>([]), [taken, setTaken] = useState(false);
  useFeed((i) => { if (i > 0) setPath([[], ["Photos"], ["Photos", "2026"], ["Photos"]][i % 4]); }, 2000, taken || props.paused, props.speed);
  return <Demo onTake={() => setTaken(true)}><Treemap {...props} path={path} onPathChange={setPath} /></Demo>;
}

/** One schedule after another, until someone takes over. */
function SchedulePreview({ defaultValue, ...props }: ScheduleBuilderProps & Base) {
  const [value, setValue] = useState(defaultValue ?? "0 9 * * *"), [taken, setTaken] = useState(false);
  useFeed((i) => { if (i > 0) setValue(["30 8,17 * * 1-5", "*/20 9-17 * * 1-5", "0 6 * * 0,6", "0 */3 * * *", "15 12 1,15 * *"][i % 5]); }, 2600, taken || props.paused, props.speed);
  return <Demo wide onTake={() => setTaken(true)}><ScheduleBuilder {...props} value={value} onChange={setValue} /></Demo>;
}

/** A vote, its result, and another vote. */
function PollPreview({ defaultValue, ...props }: PollProps & Base) {
  const [value, setValue] = useState<string[] | null>(defaultValue ?? null), [taken, setTaken] = useState(false);
  useFeed((i) => { if (i > 0) setValue([["raku"], null, ["stone"], null, ["bell"], null][i % 6]); }, 2400, taken || props.paused, props.speed);
  return <Demo wide onTake={() => setTaken(true)}><Poll {...props} value={value} onVote={setValue} onUndo={() => setValue(null)} /></Demo>;
}

/** A hand sliding it most of the way and thinking better of it. The visitor's own slide goes through. */
function SlidePreview(props: SlideButtonProps & Base) {
  const [p, setP] = useState<number | undefined>(undefined), [taken, setTaken] = useState(false);
  useFeed((i) => { const k = (i % 90) / 90; setP(k < 0.3 ? undefined : k < 0.7 ? 0.8 * Math.sin(((k - 0.3) / 0.4) * (Math.PI / 2)) ** 2 : k < 0.78 ? 0.8 : 0.8 * Math.max(0, 1 - (k - 0.78) / 0.12) ** 2); }, 40, taken || props.paused, props.speed);
  return <Demo wide onTake={() => { setTaken(true); setP(undefined); }}><SlideButton {...props} position={p} onConfirm={() => new Promise((r) => setTimeout(r, 1100))} /></Demo>;
}

/** Pages turned, a few at a time. */
function RulerPreview({ defaultPage, ...props }: PageRulerProps & Base) {
  const [page, setPage] = useState(defaultPage ?? 1), [taken, setTaken] = useState(false);
  useFeed((i) => setPage([24, 25, 26, 31, 48, 47, 12, 23][i % 8]), 1300, taken || props.paused, props.speed);
  return <Demo wide onTake={() => setTaken(true)}><PageRuler {...props} page={page} onChange={setPage} /></Demo>;
}

/** The seam, slowly to and fro. */
function ComparePreview({ defaultValue, ...props }: CompareSliderProps & Base) {
  const [value, setValue] = useState(defaultValue ?? 50), [taken, setTaken] = useState(false);
  useFeed((i) => setValue(50 - 34 * Math.cos(i / 26 + 1.33)), 50, taken || props.paused, props.speed);
  return <Demo wide onTake={() => setTaken(true)}><CompareSlider {...props} value={value} onChange={setValue} /></Demo>;
}

/** Points at one line after another. */
function SlopePreview(props: SlopeChartProps & Base) {
  const [name, setName] = useState<string | null>(null), [taken, setTaken] = useState(false);
  useFeed((i) => setName([null, "Guides", "Blog", "Workshops", null, "Gallery"][i % 6]), 1700, taken || props.paused, props.speed);
  return <Demo wide onTake={() => setTaken(true)}><div onPointerEnter={() => setTaken(true)}><SlopeChart {...props} active={name} onActiveChange={setName} /></div></Demo>;
}

export const PREVIEWS: Record<string, ComponentType<Base>> = {
  "latency-spread": LatencyPreview,
  "process-monitor": ProcessPreview,
  "log-stream": LogPreview,
  "flow-map": FlowPreview,
  stepper: StepperPreview,
  "toast-stack": ToastPreview,
  "hold-button": HoldPreview,
  "pricing-card": PricingPreview,
  "line-chart": LinePreview,
  "command-palette": CommandPreview,
  "chat-thread": ChatPreview,
  accordion: AccordionPreview,
  "code-input": CodePreview,
  "date-picker": DatePreview,
  "drop-zone": DropPreview,
  "text-field": FieldPreview,
  "select-menu": SelectPreview,
  "range-slider": RangePreview,
  "toggle-switch": TogglePreview,
  tabs: TabsPreview,
  "modal-dialog": ModalPreview,
  "audio-player": AudioPreview,
  "data-table": TablePreview,
  "donut-chart": DonutPreview,
  receipt: ReceiptPreview,
  "signature-pad": SignaturePreview,
  "star-rating": StarPreview,
  "tag-input": TagPreview,
  "kanban-board": KanbanPreview,
  "gantt-chart": GanttPreview,
  "cohort-grid": CohortPreview,
  "color-picker": ColorPreview,
  "availability-grid": HoursPreview,
  "password-field": PasswordPreview,
  "payment-card": PaymentPreview,
  "json-viewer": JsonPreview,
  "callout-tip": CalloutPreview,
  "weather-card": WeatherPreview,
  "waterfall-chart": WaterfallPreview,
  "sankey-chart": SankeyPreview,
  treemap: TreemapPreview,
  "schedule-builder": SchedulePreview,
  poll: PollPreview,
  "slide-button": SlidePreview,
  "page-ruler": RulerPreview,
  "compare-slider": ComparePreview,
  "slope-chart": SlopePreview,
};
