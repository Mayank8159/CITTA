"use client";

import { Play, RotateCcw } from "lucide-react";
import { useState } from "react";
import { PageIntro, Range } from "@/components/ui/primitives";
import { RewardChart } from "@/components/visualizations/charts";
import { useCitta } from "@/store/citta-store";
import { rewardKeys } from "@/types/citta";

export function LearningLab() {
  const { feedback, sessions, rewards, weights, setWeights, train, resetTraining } = useCitta();
  const [steps, setSteps] = useState(40);
  const latest = rewards.at(-1);
  const policy=Object.entries(latest?.distribution??{}).map(([action,adaptive])=>({action,adaptive}));
  return <div className="page">
    <PageIntro label="ILLUSTRATIVE POLICY SIMULATION" title="Learning Lab">Adjust reward priorities and compare a uniform fixed policy with a simulated adaptive policy over up to 100 steps.</PageIntro>
    <div className="split">
      <div className="stack">
        <section className="panel"><h2>Reward history</h2><p>Expected rewards use predefined action scores. The adaptive policy increases the probability of higher-scoring actions.</p><RewardChart rewards={rewards}/>
          {latest && <dl className="data-list spaced"><div><dt>Completed steps</dt><dd>{latest.step}</dd></div><div><dt>Fixed reward</dt><dd>{latest.fixed.toFixed(3)}</dd></div><div><dt>Adaptive reward</dt><dd>{latest.adaptive.toFixed(3)}</dd></div></dl>}
        </section>
        <section className="panel"><h2>Action probability</h2><div className="policy-table" role="table" aria-label="Action probability distribution">
          <div role="row"><span role="columnheader">Action</span><span role="columnheader">Adaptive</span></div>
          {policy.map(({ action, adaptive }) => <div role="row" key={action}><span role="cell">{action}</span><span role="cell">{(adaptive * 100).toFixed(1)}%</span></div>)}
        </div></section>
        <section className="panel"><h2>Local feedback history</h2>{feedback.length ? <ol className="trace-list feedback-list">{feedback.map((entry) => <li key={entry.response_id}><span>{entry.rating === "up" ? "Helpful" : "Not helpful"}</span><span>{sessions.find((session) => session.id === entry.session_id)?.title ?? "Conversation"}</span><time dateTime={String(entry.at)}>{String(entry.at).slice(0, 10)}</time></li>)}</ol> : <p>Rate a reply in Chat to see its feedback here.</p>}</section>
      </div>
      <div className="stack">
        <section className="panel stack"><h2>Reward weights</h2>
          {rewardKeys.map((key) => <Range key={key} label={key} value={weights[key]} onChange={(value) => setWeights({ ...weights, [key]: value })}/>)}
          <Range label="Training steps" value={steps} min={1} max={100} step={1} onChange={setSteps}/>
          <div className="cluster"><button className="button primary" onClick={() => train(steps)}><Play size={15}/> Run simulation</button>
            <button className="button secondary" onClick={() => { resetTraining(); setSteps(40); }}><RotateCcw size={15}/> Reset</button></div>
        </section>

      </div>
    </div>
  </div>;
}
