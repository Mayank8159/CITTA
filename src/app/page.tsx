import Link from "next/link";
import { Activity, ArrowDown, ArrowRight, ArrowUpRight, CircleDot, MoveRight, Radio, Repeat2, ScanLine } from "lucide-react";
import { AggregateCards } from "@/components/cognition/aggregates";
import { Brand } from "@/components/layout/shell";
import { Enso } from "@/components/visualizations/enso";
import { siteName } from "@/lib/brand";

const cycle = [
  { name: "Arising", description: "An input arrives. Perception and memory give it context.", icon: ScanLine },
  { name: "Presence", description: "A temporary state integrates signals and guides an action.", icon: CircleDot },
  { name: "Dissolution", description: "The moment ends. Its effects condition the next state.", icon: Repeat2 },
];

export default function Home() {
  return <div className="landing">
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-content">
        <div className="eyebrow"><span className="hero-name" lang="sa-Deva">{siteName}</span> AN EXPERIMENTAL COGNITIVE ARCHITECTURE</div>
        <h1 id="hero-title">Intelligence in<br/><em>Impermanence.</em></h1>
        <p>A Buddhist-inspired research prototype exploring how perception, affect, memory, and action shape each moment of computation.</p>
        <div className="hero-actions"><Link className="button primary" href="/chat">Explore the Mind <ArrowRight size={18}/></Link><Link className="button secondary" href="/architecture"><span><span className="hero-architecture-verb">View </span>architecture</span> <ArrowUpRight size={16}/></Link></div>
        <a className="hero-jump" href="#aggregates"><ArrowDown size={13}/> Discover the five aggregates</a>
      </div>
      <div className="hero-art"><Enso/><div className="art-label art-label-bottom"><span/> NEURAL ENSO</div></div>
    </section>
    <div className="status-band"><div><span className="status-dot"/><span>LOCAL SIMULATION</span></div><div><Activity size={15}/> Inspectable cognitive states</div><div><Radio size={15}/> Computational affect only</div><Link href="/research">Research context <ArrowUpRight size={14}/></Link></div>
    <section className="home-section" id="aggregates">
      <div className="section-head"><div><div className="eyebrow"><i/> THE PHILOSOPHICAL FRAMEWORK</div><h2>The five aggregates.</h2></div><p>Five Buddhist concepts, interpreted as engineering analogies for how a moment of computation comes together.</p></div>
      <AggregateCards/>
    </section>
    <section className="home-section cycle-section">
      <div className="section-head"><div><div className="eyebrow"><i/> THE COGNITIVE CYCLE</div><h2>Every state is temporary.</h2></div><Link className="text-link" href="/mind">Open Mind Lab <ArrowUpRight size={16}/></Link></div>
      <div className="cycle-grid">{cycle.map(({ name, description, icon: Icon }, index) => <article className="panel cycle-card" key={name}><Icon size={22}/><h3>{name}</h3><p>{description}</p>{index < 2 && <MoveRight className="cycle-arrow" size={20}/>}</article>)}</div>
    </section>
    <section className="home-section research-callout panel"><div><div className="eyebrow"><i/> RESEARCH PURPOSE</div><h2>Make each transition visible.</h2></div><div><p>Cognitive Intelligence through Transient Thought Architecture explores interpretable state changes, bounded affect, and testable response policies. Simulated mind-states provide no evidence of subjective consciousness.</p><Link className="text-link" href="/research">Read the research overview <ArrowUpRight size={16}/></Link></div></section>
    <footer className="footer"><Brand/><span>Cognitive Intelligence through Transient Thought Architecture</span><Link href="/settings">Settings</Link></footer>
  </div>;
}
