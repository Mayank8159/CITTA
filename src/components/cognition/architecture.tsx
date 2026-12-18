"use client";

import { ArrowDownRight, ArrowRight, BrainCircuit, Database, GitBranch, ScanLine, ShieldCheck, Sparkles, Waypoints } from "lucide-react";
import { Drawer, PageIntro } from "@/components/ui/primitives";
import { siteName } from "@/lib/brand";

const modules = [
  { name: "Perception + memory", icon: Database, summary: "Gather signals and retrieve context.", algorithm: "Normalize input, estimate affect, then retrieve and rank relevant memory records.", interface: "Message and session context → perception signals and memory references", status: "Keyword rules and fixtures in the frontend. Learned recognition and retrieval are proposed.", dependencies: "Message input, affect estimator, working and long-term memory." },
  { name: "State transition engine", icon: BrainCircuit, summary: "Integrate the new mind-moment.", algorithm: "Apply a bounded weighted update to each affect dimension, retaining a trace of the previous state.", interface: "Previous state and stimulus → new state and transition identifier", status: "Bounded local simulation implemented. No training required for the mock update.", dependencies: "Perception signals, persistence coefficient, previous state." },
  { name: "Strategy policy", icon: GitBranch, summary: "Choose a response strategy.", algorithm: "Select a discrete action. Compare a fixed policy with an adaptive policy offline.", interface: "Cognitive state and context → support, clarify, inform, or reflect", status: "Rule-based action selection in the frontend. Learned policy is proposed.", dependencies: "State features, action space, and offline reward definition." },
  { name: "Transformer decoder", icon: Sparkles, summary: "Draft a response conditioned on strategy.", algorithm: "Proposed autoregressive decoder with conditioning on action and session context.", interface: "Tokenized context and strategy → candidate reply", status: "Proposed, untrained. The frontend uses deterministic response templates.", dependencies: "Tokenizer, training corpus, policy outputs, decoding configuration." },
  { name: "Response validation", icon: ShieldCheck, summary: "Check the candidate before delivery.", algorithm: "Proposed checks for formatting, grounding, safety, and response-policy consistency.", interface: "Candidate reply and context → approved reply or fallback", status: "Proposed. Prototype replies are predefined.", dependencies: "Candidate response, evidence references, and validation criteria." },
  { name: "Feedback", icon: Waypoints, summary: "Record ratings and reward signals.", algorithm: "Record a rating keyed by session and response. Evaluate reward components offline.", interface: "Response identifier and feedback → review record", status: "Browser-local ratings implemented. Reward estimates are illustrative.", dependencies: "Session trace, response identifier, and offline review." },
] as const;
const offline = [
  { name: "Review trace", text: "Pair local ratings with state, action, and response identifiers for offline review." },
  { name: "Score reward", text: "Define human-reviewed criteria for helpfulness, factual accuracy, emotional appropriateness, and safety." },
  { name: "Evaluate policy", text: "Compare candidate policies against a frozen baseline and review regressions before any deployment." },
];
const phases = [
  ["Arising", "An input and its context enter the transition engine."],
  ["Presence", "The resulting state guides the choice of response strategy."],
  ["Dissolution", "The state gives way to its successor, while selected effects carry forward in the trace."],
] as const;

export function Architecture() {
  return <div className="page stack">
    <PageIntro label="SYSTEM DESIGN" title="Architecture">Explore the proposed components and the local rules that stand in for them today.</PageIntro>
    <section className="panel architecture-panel"><div className="eyebrow"><i/> INFERENCE LOOP</div><h2>From input to feedback</h2>
      <ol className="architecture-flow">{modules.map(({ name, icon: Icon, summary, algorithm, interface: io, status, dependencies }, index) =>
        <li key={name}><Drawer title={name} trigger={<button className="module"><Icon size={23}/><strong>{name}</strong><span>{summary}</span><ArrowDownRight size={15}/></button>}>
          <div className="stack technical"><section><h3>Responsibilities</h3><p>{summary}</p></section><section><h3>Proposed algorithm</h3><p>{algorithm}</p></section><section><h3>Input and output</h3><p>{io}</p></section><section><h3>Implementation and training status</h3><p>{status}</p></section><section><h3>Dependencies</h3><p>{dependencies}</p></section></div>
        </Drawer>{index < modules.length - 1 && <ArrowRight className="module-arrow" size={15}/>}</li>
      )}</ol>
    </section>
    <section className="panel offline-panel"><div className="eyebrow"><i/> PROPOSED OFFLINE LEARNING</div><h2>Feedback to policy review</h2>
      <div className="cycle-grid">{offline.map(({ name, text }) => <article className="panel cycle-card" key={name}><h3>{name}</h3><p>{text}</p></article>)}</div>
    </section>
    <section className="panel"><div className="eyebrow"><ScanLine size={14}/> MIND-MOMENT ANALOGY</div><h2>Arising, Presence, Dissolution</h2><p><span lang="sa-Deva">{siteName}</span> borrows the three phases as a computational analogy for transient states.</p>
      <div className="cycle-grid spaced">{phases.map(([name, text]) => <article className="panel cycle-card" key={name}><h3>{name}</h3><p>{text}</p></article>)}</div>
    </section>
  </div>;
}
