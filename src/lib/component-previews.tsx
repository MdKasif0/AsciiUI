"use client";
// Site only, never copied into a user's project: wrappers that feed a live data component on its detail page and card,
// the way a visitor's own app would (through its ref or hook). The component itself is the same file the prompt
// carries. Feeds are seeded, stop while paused and never start under reduced motion, so baselines stay still.
import { useEffect, useRef, useState, type ComponentType } from "react";
import LatencySpread, { type LatencySpreadHandle, type LatencySpreadProps } from "@/ascii/latency-spread";
import ProcessMonitor, { useDemoSystem, type ProcessMonitorProps } from "@/ascii/process-monitor";
import LogStream, { type LogStreamHandle, type LogStreamProps } from "@/ascii/log-stream";
import FlowMap, { type FlowMapProps } from "@/ascii/flow-map";
import { LATENCY_SERVICES, latencySample, logLine } from "./component-examples";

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

export const PREVIEWS: Record<string, ComponentType<Base>> = {
  "latency-spread": LatencyPreview,
  "process-monitor": ProcessPreview,
  "log-stream": LogPreview,
  "flow-map": FlowPreview,
};
