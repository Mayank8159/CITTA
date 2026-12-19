"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { emotionColors } from "@/components/emotions/affect";
import { emotionKeys, type RewardSample, type Transition } from "@/types/citta";

function Plot({ data, lines, label }: { data: object[]; lines: { key: string; color: string }[]; label: string }) {
  if (!data.length) return <p className="chart-empty">Run a simulation to plot results.</p>;
  return <div className="plot" role="group" aria-label={label}>
    <ResponsiveContainer width="100%" height={224} minWidth={0}>
      <LineChart data={data} margin={{ top: 15, bottom: 8, left: -19, right: 13 }}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="3 4" vertical={false}/>
        <XAxis dataKey="step" tick={{ fill: "var(--muted)", fontSize: 11 }} stroke="var(--line)" minTickGap={24}/>
        <YAxis domain={[0, 1]} ticks={[0, .25, .5, .75, 1]} tick={{ fill: "var(--muted)", fontSize: 11 }} stroke="var(--line)"/>
        <Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 7 }} labelStyle={{ color: "var(--text)" }} labelFormatter={(value) => `Step ${value}`} formatter={(value) => typeof value === "number" ? value.toFixed(3) : value}/>
        {lines.map(({ key, color }) => <Line key={key} type="linear" dataKey={key} stroke={color} strokeWidth={2} isAnimationActive={false} dot={data.length < 2}/>)}
      </LineChart>
    </ResponsiveContainer>
    <div className="chart-legend">{lines.map(({ key, color }) => <span key={key}><i style={{ background: color }}/>{key}</span>)}</div>
  </div>;
}
export function AffectChart({ transitions }: { transitions: Pick<Transition,"current">[] }) {
  const data = transitions.map(({ current }) => ({ step: current.step, ...current.affect }));
  return <Plot data={data} lines={emotionKeys.map((key) => ({ key, color: emotionColors[key] }))} label="Simulated affect history"/>
}
export function RewardChart({ rewards }: { rewards: RewardSample[] }) {
  return <Plot data={rewards} lines={[{ key: "fixed", color: "#9da8c0" }, { key: "adaptive", color: "#e0ba63" }]} label="Simulated reward history"/>;
}
