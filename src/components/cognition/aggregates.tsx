import { Aperture, Box, Fingerprint, Layers3, Waves } from "lucide-react";

export const aggregates = [
  { name: "Rupa", pali: "Rūpa", meaning: "Form", description: "The material substrate and signals entering the system.", icon: Box, color: "gold" },
  { name: "Vedana", pali: "Vedanā", meaning: "Feeling tone", description: "The pleasant, unpleasant, or neutral tone of a signal.", icon: Waves, color: "rose" },
  { name: "Sanna", pali: "Saññā", meaning: "Perception", description: "Recognizing patterns and organizing what is perceived.", icon: Fingerprint, color: "teal" },
  { name: "Sankhara", pali: "Saṅkhāra", meaning: "Formations", description: "The intentions and tendencies that shape a response.", icon: Layers3, color: "violet" },
  { name: "Vinnana", pali: "Viññāṇa", meaning: "Integration", description: "A consciousness-inspired analogy for combining signals.", icon: Aperture, color: "gold" },
] as const;

export function AggregateCards() {
  return <div className="aggregate-grid">{aggregates.map(({ pali, meaning, description, icon: Icon, color }) =>
    <article className="aggregate-card" key={pali}><span className={`aggregate-icon ${color}`}><Icon size={22} strokeWidth={1.35}/></span>
      <h3>{pali}</h3><div className="aggregate-meaning">{meaning}</div><p>{description}</p>
    </article>
  )}</div>;
}
