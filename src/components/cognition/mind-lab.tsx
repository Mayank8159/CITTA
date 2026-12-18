"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { aggregates } from "@/components/cognition/aggregates";
import { EmotionBars, Valence } from "@/components/emotions/affect";
import { PageIntro, Range } from "@/components/ui/primitives";
import { AffectChart } from "@/components/visualizations/charts";
import { Enso } from "@/components/visualizations/enso";
import { useClientReady, useMotionAllowed } from "@/hooks/use-motion";
import { cittaService } from "@/lib/citta-service";
import { useCitta } from "@/store/citta-store";
import type { CognitiveState, Stimulus } from "@/types/citta";

function StaticField() { return <Enso className="lab-enso" still/>; }
const Sphere = dynamic(() => import("@/components/visualizations/particle-sphere"), { ssr: false, loading: StaticField });
class VisualBoundary extends Component<{ children: ReactNode }, { fallback: boolean }> {
  state = { fallback: false };
  static getDerivedStateFromError() { return { fallback: true }; }
  render() { return this.state.fallback ? <StaticField/> : this.props.children; }
}

function MindVisual({ state }: { state: CognitiveState }) {
  const motion = useMotionAllowed();
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    if (!motion) return;
    try {
      const context = document.createElement("canvas").getContext("webgl2");
      if (context) {
        context.getExtension("WEBGL_lose_context")?.loseContext();
        const frame = requestAnimationFrame(() => setAvailable(true));
        return () => cancelAnimationFrame(frame);
      }
    } catch { /* The procedural 2D visual remains available. */ }
  }, [motion]);
  return <section className="panel mind-visual" aria-label="Cognitive field">
    <div className="mind-visual-head"><span className="eyebrow"><i/> STATE FIELD</span><span className="mono">C<sub>t</sub> · {state.step.toString().padStart(3, "0")}</span></div>
    <div className="mind-field">
      <div className="sphere-stage" aria-hidden="true"><div className="orbit-rings" style={{ scale: .9 + state.affect.curiosity * .2, opacity: .48 + state.arousal * .5, borderColor: state.valence < 0 ? "var(--rose)" : "var(--gold)" }}/><VisualBoundary>{available && motion ? <Sphere state={state}/> : <StaticField/>}</VisualBoundary></div>
      <div className="mind-nodes">{aggregates.map(({ name, pali, meaning, description, icon: Icon, color }) => <div key={name} className="mind-node" title={description}><Icon size={17} className={color}/><div><strong>{pali}</strong><small>{meaning}</small></div></div>)}</div>
    </div>
    <p className="chat-small">The five aggregates serve as engineering analogies. The sphere encodes simulated arousal, curiosity, and valence.</p>
  </section>;
}
export function MindLab() {
  const { transitions, settings, updateSettings, stimulus, setStimulus, step, resetSimulation, hiddenMemory } = useCitta();
  const [playing, setPlaying] = useState(false);
  const ready = useClientReady();
  const latest = transitions.at(-1);
  const state = latest?.current ?? cittaService.initialState();
  const context = cittaService.listMemory().find((record) => record.kind === "working" && !hiddenMemory.includes(record.id));
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => step(), 1150 / settings.speed);
    return () => window.clearInterval(timer);
  }, [playing, settings.speed, step]);
  return <div className="page">
    <PageIntro label="LOCAL SIMULATION" title="Live Mind Lab">Inspect how a temporary cognitive state changes as signals arrive, persist, and decay.</PageIntro>
    <div className="split mind-layout">
      <div className="stack"><MindVisual state={state}/><section className="panel mind-trajectory"><h2>Affect trajectory</h2><AffectChart transitions={transitions}/></section></div>
      <div className="stack">
        <section className="panel stack mind-controls"><h2>Simulation controls</h2>
          <div className="cluster">
            <button className="button primary" onClick={() => setPlaying(true)} disabled={!ready || playing}><Play size={15}/> Play</button>
            <button className="button secondary" onClick={() => setPlaying(false)} disabled={!playing}><Pause size={15}/> Pause</button>
            <button className="button secondary" onClick={() => step()}><SkipForward size={15}/> Step</button>
            <button className="button secondary" onClick={() => { setPlaying(false); resetSimulation(); }}><RotateCcw size={15}/> Reset</button>
          </div>
          <label className="field">Stimulus<select aria-label="Stimulus" disabled={!ready} value={stimulus} onChange={(event) => setStimulus(event.target.value as Stimulus)}>{cittaService.getStimuli().map((value) => <option value={value} key={value}>{value}</option>)}</select></label>
          <Range label="Emotional persistence" value={settings.persistence} onChange={(persistence) => updateSettings({ persistence })}/>
          <Range label="Simulation speed" value={settings.speed} min={.5} max={3} step={.1} suffix="×" onChange={(speed) => updateSettings({ speed })}/>
        </section>
        <section className="panel mind-state"><h2>Current state</h2><dl className="data-list"><div><dt>C<sub>t</sub> / Previous</dt><dd>#{state.step} / {latest ? `#${latest.previous.step}` : "—"}</dd></div><div><dt>Phase</dt><dd>{state.phase}</dd></div><div><dt>Transition input</dt><dd>{state.context}</dd></div><div><dt>Example memory context</dt><dd>{context?.title ?? "No working records"}</dd></div><div><dt>Selected action</dt><dd>{state.action}</dd></div></dl><EmotionBars values={state.affect}/><Valence state={state}/>{latest && <details className="previous-state"><summary>Previous affect state</summary><EmotionBars values={latest.previous.affect}/></details>}</section>
        <section className="panel mind-history"><h2>Transition history</h2>{latest ? <ol className="trace-list">{transitions.slice(-7).reverse().map(({ id, stimulus, current }) => <li key={id}><span>#{id}</span><span>{stimulus} · {current.phase}</span></li>)}</ol> : <p>Step or play to create the first transition.</p>}</section>
      </div>
    </div>
  </div>;
}
