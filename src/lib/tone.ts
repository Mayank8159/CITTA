import { emotionKeys, type Emotion, type Levels, type Scores, type ChatResponse } from "@/types/citta";

export const colors = {
  joy: "#FBBF24", sadness: "#60A5FA", anger: "#F87171",
  fear: "#A78BFA", curiosity: "#22D3EE", calmness: "#34D399",
};

export function dimensions(values?: Scores, levels?: Levels) {
  return emotionKeys.flatMap(key => {
    const value = values?.[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) return [];
    const level = levels?.[key] ?? (value < .35 ? "low" : value < .7 ? "moderate" : "high");
    return [{ key, value, level, percent: (value * 100).toFixed(2) + "%" }];
  });
}

export function dominant(values?: Scores) {
  return dimensions(values).sort((a,b) => b.value - a.value).at(0);
}

export function orbStyle(values?: Scores) {
  const rows = dimensions(values);
  const total = rows.reduce((sum,d) => sum + d.value, 0);
  if (!total) return {};
  // Only the light mix uses relative weights. Meters always use the original values.
  const channel = (start:number) => Math.round(rows.reduce((sum, {key,value}) =>
    sum + value * parseInt(colors[key].slice(start,start+2),16),0) / total);
  const lead = dominant(values)!;
  const periods: Record<Emotion, number> = { joy:3, sadness:8, anger:4, fear:2.4, curiosity:3.6, calmness:6 };
  return {
    "--blend": "rgb(" + [1,3,5].map(channel).join(" ") + ")",
    "--accent": colors[lead.key], "--cycle": periods[lead.key] + "s",
    "--pulse": 1.025 + lead.value * (lead.key === "joy" ? .11 : .055),
  };
}

export function badges(reply:Pick<ChatResponse,"routing"|"alternate">) {
  const r = reply.routing;
  const result = [];
  if (r?.style === "gentle") result.push("Gentle response");
  if (r?.style === "upbeat") result.push("Upbeat response");
  if (r?.decision === "context" || ["previous_turn","topic_followup"].includes(r?.style_source ?? "")) result.push("Context-aware");
  if (reply.alternate === true || r?.alternate === true) result.push("Alternative response");
  return result;
}
