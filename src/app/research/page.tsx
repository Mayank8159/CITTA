import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AggregateCards } from "@/components/cognition/aggregates";
import { PageIntro } from "@/components/ui/primitives";
import { siteName } from "@/lib/brand";

export const metadata: Metadata = { title: "Research" };
const readings = [
  ["The Characteristic of Nonself", "SN 22.59 · The five aggregates and impermanence", "https://suttacentral.net/sn22.59/en/bodhi"],
  ["Conditions", "SN 12.20 · Dependent origination", "https://suttacentral.net/sn12.20/en/bodhi"],
  ["The Development of the Faculties", "MN 152 · Equanimity and sense experience", "https://www.wordsofthebuddha.org/mn152"],
  ["Abhidharma", "Stanford Encyclopedia of Philosophy · Mind and momentariness", "https://plato.stanford.edu/entries/abhidharma/"],
] as const;

export default function ResearchPage() {
  return <div className="page">
    <PageIntro label="PROJECT AND RESEARCH" title="A mind in moments.">Cognitive Intelligence through Transient Thought Architecture is an experiment in making changes in computational state visible and testable.</PageIntro>
    <div className="split">
      <div className="stack">
        <section className="panel stack"><h2>Philosophical inspiration</h2><p>The name <em lang="sa-Deva">{siteName}</em> comes from <em lang="pi-Latn">citta</em>, a Pāli term for mind whose meaning varies by context. The five aggregates are a framework for analyzing experience. The project uses them as engineering analogies for inputs, feeling tone, recognition, formations, and integration.</p>
          <p><strong>Impermanence</strong> informs the use of transient states. <strong>Dependent origination</strong> inspires tracing how inputs, prior affect, and context jointly condition the next state. <strong>Equanimity</strong> inspires experiments in moderating abrupt responses. The <strong>mind-moment model</strong> informs the Arising, Presence, and Dissolution cycle.</p></section>
        <section className="panel stack"><h2>Objectives and evaluation</h2><p>Trace each response to inputs, memory context, and policy choices. Evaluate affect transitions for reproducibility, boundedness, and stability. Compare response strategies against a frozen baseline using held-out scenarios and independent ratings for helpfulness, factual accuracy, emotional appropriateness, and safety.</p>
          <Link className="text-link" href="/architecture">Inspect the architecture <ArrowUpRight size={15}/></Link></section>
        <section className="panel stack"><h2>Milestones</h2><ol className="research-list"><li><strong>Frontend prototype</strong> — local simulations, traces, and feedback capture.</li><li><strong>Proposed backend</strong> — typed service adapter and reproducible state traces.</li><li><strong>Proposed model research</strong> — scoped decoder experiments, emotion recognition evaluation, and offline policy comparisons.</li></ol></section>
      </div>
      <div className="stack">
        <section className="panel stack"><h2>What the prototype measures</h2><p>Chat replies are scripted. Emotion estimates use keyword rules, memory is illustrative, and policy rewards use predefined scores. The simulations make no claim about trained-model performance.</p><p>Computational affect and simulated mind-states provide no evidence of subjective consciousness.</p></section>
        <section className="panel"><h2>Foundational reading</h2><ul className="reading-list">{readings.map(([name, description, url]) => <li key={name}><a href={url}><span>{name}<small>{description}</small></span><ArrowUpRight size={17}/></a></li>)}</ul></section>
      </div>
    </div>
    <section className="spaced"><h2 className="research-aggregates">Five engineering analogies</h2><AggregateCards/></section>
  </div>;
}
