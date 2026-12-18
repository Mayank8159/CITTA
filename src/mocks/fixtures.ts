import { siteName } from "@/lib/brand";
import type { EmotionVector, MemoryRecord, PolicyAction, Stimulus } from "@/types/citta";

export const stimuli: Record<Stimulus, EmotionVector> = {
  neutral: { joy: .25, sadness: .10, anger: .07, fear: .12, curiosity: .52, calmness: .72 },
  praise: { joy: .89, sadness: .04, anger: .03, fear: .06, curiosity: .68, calmness: .73 },
  criticism: { joy: .13, sadness: .53, anger: .74, fear: .41, curiosity: .42, calmness: .22 },
  success: { joy: .94, sadness: .02, anger: .04, fear: .06, curiosity: .79, calmness: .61 },
  failure: { joy: .10, sadness: .81, anger: .38, fear: .56, curiosity: .35, calmness: .28 },
  uncertainty: { joy: .23, sadness: .21, anger: .12, fear: .70, curiosity: .91, calmness: .31 },
};

export const responses: Record<Stimulus, { action: PolicyAction; estimate: Partial<EmotionVector>; replies: [string, string] }> = {
  praise: { action: "reflect", estimate: { joy: .83 }, replies: ["Thank you. What part of that felt most useful to you?", "I’m glad that helped. Which part would you like to explore further?"] },
  criticism: { action: "clarify", estimate: { anger: .76 }, replies: ["That sounds frustrating. Which part would you like to examine first?", "Let’s take a closer look. What would you change about the outcome?"] },
  success: { action: "reflect", estimate: { joy: .88, calmness: .45 }, replies: ["That sounds like progress. What do you think made the difference?", "It might help to capture what worked so you can return to it next time. Where would you start?"] },
  failure: { action: "support", estimate: { sadness: .81 }, replies: ["That sounds difficult. Want to review what happened together?", "We can slow down and look at one piece at a time. What feels most pressing right now?"] },
  uncertainty: { action: "clarify", estimate: { fear: .56, curiosity: .66 }, replies: ["There may be a few ways to approach this. What do you already know, and what is still uncertain?", "Let’s start with the part you want to understand most. What question would you put first?"] },
  neutral: { action: "inform", estimate: { calmness: .54 }, replies: ["I’m following. Tell me a little more about what you’d like to explore.", "Could you give me an example of what you have in mind?"] },
};

export const topicResponses = {
  architecture: [`${siteName} models a mind-moment as a bounded state transition. Perception and memory inform a policy, which would guide a proposed decoder. This prototype illustrates the sequence with local rules.`, "The architecture separates transient state, response strategy, and feedback. The current prototype lets you inspect them while the proposed decoder and learning pipeline remain research milestones."],
  aggregates: ["The five aggregates inspire five engineering lenses: form, feeling tone, recognition, formations, and integration. The mapping is an analogy for inspecting computation.", "The analogy organizes input, valence, perception, intention, and integration. Each is represented by an inspectable part of the proposed system."],
  emotions: ["The demo represents affect with six numbers between zero and one. A persistence parameter controls how strongly the next state carries forward its previous values.", "Affect changes with an explicit weighted update. You can adjust persistence in the Emotion Lab and watch how long the previous state influences the trajectory."],
  consciousness: ["The prototype simulates measurable changes in computational state. Those changes provide no evidence of subjective experience or artificial consciousness.", `${siteName} uses consciousness-inspired information integration as an engineering analogy. It makes no claim about what, if anything, a system experiences.`]
} as const;

export const memory: MemoryRecord[] = [
  { id: "m1", kind: "working", title: "Current stimulus window", description: "A short-lived record of the selected signal and its contribution to the next transition.", tags: ["stimulus", "state"], timestamp: "2026-01-12T10:24:00Z", relevance: .96 },
  { id: "m2", kind: "episodic", title: "Uncertainty during a task", description: "An illustrative event in which high curiosity and moderate fear led to a clarifying action.", tags: ["uncertainty", "policy"], timestamp: "2026-01-11T16:12:00Z", relevance: .89 },
  { id: "m3", kind: "semantic", title: "Dependent origination", description: "An organizing concept for tracing how outcomes arise from multiple conditions.", tags: ["conditions", "research"], timestamp: "2026-01-10T09:14:00Z", relevance: .84 },
  { id: "m4", kind: "working", title: "Response strategy candidate", description: "A temporary reference to the support action while the policy selects a response pattern.", tags: ["strategy", "policy"], timestamp: "2026-01-12T10:22:00Z", relevance: .79 },
  { id: "m5", kind: "episodic", title: "Positive outcome rehearsal", description: "A synthetic transition following a success stimulus and a reflection strategy.", tags: ["success", "reflection"], timestamp: "2026-01-09T15:50:00Z", relevance: .72 },
  { id: "m6", kind: "semantic", title: "Emotional persistence", description: "The coefficient that sets how much previous affect carries into a new mind-state.", tags: ["affect", "equation"], timestamp: "2026-01-08T12:00:00Z", relevance: .68 },
];
