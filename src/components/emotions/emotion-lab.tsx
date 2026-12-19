"use client";

import { useEffect, useState } from "react";
import { Play, Pause, RotateCcw, SkipForward } from "lucide-react";
import { EmotionBars } from "@/components/emotions/affect";
import { PageIntro, Range } from "@/components/ui/primitives";
import { AffectChart } from "@/components/visualizations/charts";
import { useCitta } from "@/store/citta-store";
import { emotionKeys, type CognitiveState, type Stimulus } from "@/types/citta";

function AffectMap({ state }: { state: CognitiveState }) {
  const left = 50 + 50 * state.valence;
  const top = (1 - state.arousal) * 100;
  return <div className="affect-map-wrap">
    <div className="affect-axis"><span>High arousal</span><span>Low arousal</span></div>
    <div className="affect-map" role="img" aria-label={`Valence ${state.valence.toFixed(2)}, arousal ${state.arousal.toFixed(2)}`}><span style={{ left: `${left}%`, top: `${top}%` }}/></div>
    <div className="affect-axis-x"><span>Unpleasant</span><span>Pleasant</span></div>
  </div>;
}
export function EmotionLab() {
  const { baseline,presets,error,initLab,transitions, settings, updateSettings, stimulus, setStimulus, step, resetSimulation, sessions, activeId } = useCitta();
  const [custom, setCustom] = useState<CognitiveState["affect"] | null>(null);
  const [running, setRunning] = useState(false);
  const state = transitions.at(-1)?.current ?? baseline;
  const estimate = sessions.find((session) => session.id === activeId)?.turns.at(-1)?.reply?.user_emotion;
  const input = custom ?? presets?.[stimulus];
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => step(custom ?? stimulus), 1150 / settings.speed);
    return () => window.clearInterval(timer);
  }, [custom, running, settings.speed, step, stimulus]);
  if(!state || !presets || !input)return <div className="page"><h1>Emotion Lab</h1>{error?<button className="button secondary" onClick={initLab}>Retry</button>:<p className="waiting">Loading state...</p>}</div>;
  return <div className="page">
    <PageIntro label="BOUNDED AFFECT SIMULATION" title="Emotion Lab">Adjust the incoming signal and watch six simulated affect dimensions evolve over time.</PageIntro>
    <div className="split">
      <div className="stack">
        <section className="panel affect-panel"><h2>Internal affect</h2><div className="emotion-grid"><EmotionBars values={state.affect}/><AffectMap state={state}/></div></section>
        <section className="panel"><h2>Affect over time</h2><AffectChart transitions={transitions}/></section>
        <section className="panel"><h2>User emotion estimates</h2><p>Model estimates from the latest reply in the active conversation.</p>
          {estimate ? <EmotionBars values={estimate}/> : <p className="spaced">Send a message in Chat to see an estimate.</p>}
        </section>
      </div>
      <div className="stack">
        <section className="panel stack"><h2>Stimulus controls</h2>
          <label className="field">Stimulus preset<select aria-label="Stimulus preset" value={stimulus} onChange={(event) => { setStimulus(event.target.value as Stimulus); setCustom(null); }}>{Object.keys(presets).map((value) => <option key={value}>{value}</option>)}</select></label>
          {emotionKeys.map((key) => <Range key={key} label={key} value={input[key]} onChange={(value) => setCustom({ ...input, [key]: value })}/>)}
          <Range label="Emotional persistence" value={settings.persistence} onChange={(persistence) => updateSettings({ persistence })}/>
          <div className="cluster"><button className="button primary" onClick={() => step(custom ?? stimulus)}><SkipForward size={15}/> Apply step</button>
            <button className="button secondary" onClick={() => setRunning(!running)}>{running ? <Pause size={15}/> : <Play size={15}/>} {running ? "Pause" : "Play"}</button>
            <button className="button secondary" onClick={() => { setRunning(false); setCustom(null); resetSimulation(); }}><RotateCcw size={15}/> Reset</button></div>
        </section>
        <section className="panel"><h2>Update rule</h2><code className="equation">e_next = clip(α × e_current + (1 − α) × stimulus, 0, 1)</code><p>Each dimension updates independently. Higher α retains more of the previous state. The Emotion Lab shares its trace with Mind Lab.</p></section>
      </div>
    </div>
  </div>;
}
