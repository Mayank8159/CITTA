import { useId, useState, type CSSProperties } from "react";
import { ChevronDown, Info, Waves } from "lucide-react";
import type { ChatResponse, Levels, Scores } from "@/types/citta";
import { colors, dimensions, dominant, orbStyle } from "@/lib/tone";

const explanations = {
  joy: "Positive, cheerful or delighted language.",
  sadness: "Expressions of loss or disappointment.",
  anger: "Frustrated or irritated language.",
  fear: "Signals of worry or apprehension.",
  curiosity: "Interest in learning or exploration.",
  calmness: "A steady, relaxed tone.",
};

export const disclaimer = "Emotion values are experimental AI estimates and may be inaccurate.";

export function Bars({values, levels}:{values?:Scores; levels?:Levels}) {
  const id = useId();
  const rows = dimensions(values,levels);
  if (!rows.length) return <p className="muted chat-small">No estimates saved for this turn.</p>;
  return <div className="tone-bars">{rows.map(({key, percent, level}) =>
    <div key={key} style={{"--tone":colors[key]} as CSSProperties}>
      <div className="tone-row">
        <button type="button" aria-describedby={id+key}><i/>{key}<Info size={11}/></button>
        <span role="tooltip" id={id+key}>{explanations[key]}</span>
        <span>{level}</span><b>{percent}</b>
      </div>
      <div className="tone-track" role="meter" aria-label={key} aria-valuenow={parseFloat(percent)} aria-valuemin={0} aria-valuemax={100}>
        <div style={{width:percent}}/>
      </div>
    </div>)}</div>;
}

export function Analysis({reply}:{reply:ChatResponse}) {
  const [open,toggle] = useState(false);
  const top = dominant(reply.response_emotion);
  if (!top) return null;
  return <div className="analysis">
    <button aria-expanded={open} onClick={event=>{
      const section=event.currentTarget.parentElement;
      toggle(!open);
      if(!open) requestAnimationFrame(()=>section?.scrollIntoView({block:"nearest"}));
    }}>
      <Waves size={16} color={colors[top.key]}/><strong>{top.key} {top.percent}</strong>
      Emotional Analysis <ChevronDown size={13}/>
    </button>
    {open && <div><Bars values={reply.response_emotion} levels={reply.response_emotion_levels}/>
      <p className="muted chat-small">{disclaimer}</p></div>}
  </div>;
}

export type Phase = "Idle" | "Listening" | "Processing" | "Responding" | "Completed" | "Error";

export function Orb({values,phase}:{values?:Scores;phase:Phase}) {
  return <span className="tone-orb" data-phase={phase} data-tone={dominant(values)?.key}
    style={orbStyle(values) as CSSProperties} role="img" aria-label={"CITTA · "+phase}>
    <span/><i/>
  </span>;
}
