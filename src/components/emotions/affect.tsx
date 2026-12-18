import { emotionKeys, type CognitiveState, type EmotionVector } from "@/types/citta";

export const emotionColors = { joy: "#e0ba63", sadness: "#8c9fd6", anger: "#e28983", fear: "#b8a2e4", curiosity: "#68c9d2", calmness: "#71c9aa" };

export function EmotionBars({ values }: { values: Partial<EmotionVector> }) {
  return <div className="emotion-bars">{emotionKeys.filter((key) => values[key] !== undefined).map((key) => {
    const value = values[key] ?? 0;
    return <div key={key} className="emotion-row"><div><span>{key}</span><span className="mono">{value.toFixed(2)}</span></div>
      <meter aria-label={key} min={0} max={1} value={value} style={{ "--meter-color": emotionColors[key] } as React.CSSProperties}>{value.toFixed(2)}</meter>
    </div>;
  })}</div>;
}
export function Valence({ state }: { state: CognitiveState }) {
  return <div className="valence"><div><span>Valence</span><span className="mono">{state.valence.toFixed(2)}</span></div>
    <div className="valence-track" role="meter" aria-label="Valence" aria-valuemin={-1} aria-valuemax={1} aria-valuenow={state.valence}><span style={{ left: `${50 + state.valence * 50}%` }}/></div>
    <div className="label"><span>Unpleasant</span><span>Pleasant</span></div>
  </div>;
}
