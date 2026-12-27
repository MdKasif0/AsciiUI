import type { ComponentType } from "react";
import BlockBanner from "./block-banner";
import ScrambleReveal from "./scramble-reveal";
import TicketStub from "./ticket-stub";
import ScissorsCutLine from "./scissors-cut-line";
import NotFound from "./not-found";
import EmptyInbox from "./empty-inbox";
import OrbitingBox from "./orbiting-box";
import TypingDots from "./typing-dots";
import GlitchText from "./glitch-text";
import LoadingButton from "./loading-button";
import BoxCard from "./box-card";
import BlockProgressBar from "./block-progress-bar";
import BouncingBall from "./bouncing-ball";
import WaveBars from "./wave-bars";
import Typewriter from "./typewriter";
import BoxedButton from "./boxed-button";
import BracketButton from "./bracket-button";
import LineSpinner from "./line-spinner";
import TerminalWindow from "./terminal-window";
import WaveDivider from "./wave-divider";
import Sparkline from "./sparkline";
import BarChart from "./bar-chart";
import ContributionGraph from "./contribution-graph";
import UptimeBars from "./uptime-bars";
import TerminalDemo from "./terminal-demo";
import { COMPONENT_EXAMPLES } from "@/lib/component-examples";
import { PREVIEWS } from "@/lib/component-previews";
import RankedBars from "./ranked-bars";
import LatencySpread from "./latency-spread";
import Candles from "./candles";
import ProcessMonitor from "./process-monitor";
import LogStream from "./log-stream";
import BulletMeter from "./bullet-meter";
import StatStrip from "./stat-strip";
import Funnel from "./funnel";
import BubblePlot from "./bubble-plot";
import DotMap from "./dot-map";
import FlowMap from "./flow-map";
import RolloutGates from "./rollout-gates";
import CachePath from "./cache-path";
import JobQueue from "./job-queue";
import GitGraph from "./git-graph";
import DisplayTitle from "./display-title";
import SplitFlap from "./split-flap";
import StatusTicker from "./status-ticker";
import Countdown from "./countdown";
import CreditsRoll from "./credits-roll";
import FileTree from "./file-tree";
import DiffView from "./diff-view";
import Keycaps from "./keycaps";
import Stepper from "./stepper";
import ToastStack from "./toast-stack";
import HoldButton from "./hold-button";
import PricingCard from "./pricing-card";
import LineChart from "./line-chart";
import QrCode from "./qr-code";
import CommandPalette from "./command-palette";
import ChatThread from "./chat-thread";
import Accordion from "./accordion";
import CodeInput from "./code-input";
import DatePicker from "./date-picker";
import DropZone from "./drop-zone";
import TextField from "./text-field";
import SelectMenu from "./select-menu";
import RangeSlider from "./range-slider";
import ToggleSwitch from "./toggle-switch";
import Tabs from "./tabs";
import ModalDialog from "./modal-dialog";
import AudioPlayer from "./audio-player";
import DataTable from "./data-table";
import DonutChart from "./donut-chart";
import Receipt from "./receipt";
import SignaturePad from "./signature-pad";
import SeatMap from "./seat-map";
import StarRating from "./star-rating";
import TagInput from "./tag-input";
import KanbanBoard from "./kanban-board";
import ActionMenu from "./action-menu";
import CodeBlock from "./code-block";
import MeetingPlanner from "./meeting-planner";
import GanttChart from "./gantt-chart";
import CohortGrid from "./cohort-grid";
import ColorPicker from "./color-picker";
import AvailabilityGrid from "./availability-grid";
import PasswordField from "./password-field";
import PaymentCard from "./payment-card";
import JsonViewer from "./json-viewer";
import CalloutTip from "./callout-tip";
import WeatherCard from "./weather-card";
import WaterfallChart from "./waterfall-chart";
import SankeyChart from "./sankey-chart";
import Treemap from "./treemap";
import ScheduleBuilder from "./schedule-builder";
import FilterBuilder from "./filter-builder";
import Poll from "./poll";
import SlideButton from "./slide-button";
import EventCalendar from "./event-calendar";
import PageRuler from "./page-ruler";
import CompareSlider from "./compare-slider";
import AvatarGroup from "./avatar-group";
import SlopeChart from "./slope-chart";
import OrgChart from "./org-chart";
import { META, type AsciiMeta } from "./meta";

export { CATEGORIES, META, type AsciiCategory, type AsciiMeta } from "./meta";

/** Props every ASCII component accepts. Animated ones also take speed and paused. */
export type BaseAsciiProps = { color?: string; className?: string; speed?: number; paused?: boolean };

/** example: demo props for the site's previews (data components show an empty state without data). */
export type AsciiEntry = AsciiMeta & { Component: ComponentType<BaseAsciiProps>; example: Record<string, unknown> };

const COMPONENTS: Record<string, ComponentType<BaseAsciiProps>> = {
  "line-spinner": LineSpinner,
  "block-banner": BlockBanner,
  "bracket-button": BracketButton,
  "terminal-window": TerminalWindow,
  "wave-divider": WaveDivider,
  "block-progress-bar": BlockProgressBar,
  "bouncing-ball": BouncingBall,
  "wave-bars": WaveBars,
  "typewriter": Typewriter,
  "boxed-button": BoxedButton,
  "orbiting-box": OrbitingBox,
  "typing-dots": TypingDots,
  "glitch-text": GlitchText,
  "loading-button": LoadingButton,
  "box-card": BoxCard,
  "scramble-reveal": ScrambleReveal,
  "ticket-stub": TicketStub,
  "scissors-cut-line": ScissorsCutLine,
  "not-found": NotFound,
  "empty-inbox": EmptyInbox,
  sparkline: Sparkline,
  "bar-chart": BarChart,
  "contribution-graph": ContributionGraph,
  "uptime-bars": UptimeBars,
  "terminal-demo": TerminalDemo,
  "ranked-bars": RankedBars,
  "latency-spread": LatencySpread,
  "candles": Candles,
  "process-monitor": ProcessMonitor,
  "log-stream": LogStream,
  "bullet-meter": BulletMeter,
  "stat-strip": StatStrip,
  "funnel": Funnel,
  "bubble-plot": BubblePlot,
  "dot-map": DotMap,
  "flow-map": FlowMap,
  "rollout-gates": RolloutGates,
  "cache-path": CachePath,
  "job-queue": JobQueue,
  "git-graph": GitGraph,
  "display-title": DisplayTitle,
  "split-flap": SplitFlap,
  "status-ticker": StatusTicker,
  "countdown": Countdown,
  "credits-roll": CreditsRoll,
  "file-tree": FileTree,
  "diff-view": DiffView,
  "keycaps": Keycaps,
  "stepper": Stepper,
  "toast-stack": ToastStack,
  "hold-button": HoldButton,
  "pricing-card": PricingCard,
  "line-chart": LineChart,
  "qr-code": QrCode,
  "command-palette": CommandPalette,
  "chat-thread": ChatThread,
  "accordion": Accordion,
  "code-input": CodeInput,
  "date-picker": DatePicker,
  "drop-zone": DropZone,
  "text-field": TextField,
  "select-menu": SelectMenu,
  "range-slider": RangeSlider,
  "toggle-switch": ToggleSwitch,
  "tabs": Tabs,
  "modal-dialog": ModalDialog,
  "audio-player": AudioPlayer,
  "data-table": DataTable,
  "donut-chart": DonutChart,
  "receipt": Receipt,
  "signature-pad": SignaturePad,
  "seat-map": SeatMap,
  "star-rating": StarRating,
  "tag-input": TagInput,
  "kanban-board": KanbanBoard,
  "action-menu": ActionMenu,
  "code-block": CodeBlock,
  "meeting-planner": MeetingPlanner,
  "gantt-chart": GanttChart,
  "cohort-grid": CohortGrid,
  "color-picker": ColorPicker,
  "availability-grid": AvailabilityGrid,
  "password-field": PasswordField,
  "payment-card": PaymentCard,
  "json-viewer": JsonViewer,
  "callout-tip": CalloutTip,
  "weather-card": WeatherCard,
  "waterfall-chart": WaterfallChart,
  "sankey-chart": SankeyChart,
  "treemap": Treemap,
  "schedule-builder": ScheduleBuilder,
  "filter-builder": FilterBuilder,
  "poll": Poll,
  "slide-button": SlideButton,
  "event-calendar": EventCalendar,
  "page-ruler": PageRuler,
  "compare-slider": CompareSlider,
  "avatar-group": AvatarGroup,
  "slope-chart": SlopeChart,
  "org-chart": OrgChart,
};

/** Metadata joined with the live component, in library order. Live data components show through a site-only feed. */
export const registry: AsciiEntry[] = META.map((m) => ({ ...m, Component: PREVIEWS[m.slug] ?? COMPONENTS[m.slug], example: COMPONENT_EXAMPLES[m.slug] ?? {} }));

export const getEntry = (slug: string) => registry.find((e) => e.slug === slug);
