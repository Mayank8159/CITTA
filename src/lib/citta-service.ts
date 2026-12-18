import { siteName } from "@/lib/brand";
import { memory, responses, stimuli, topicResponses } from "@/mocks/fixtures";
import { emotionKeys, rewardKeys, type ChatRequest, type ChatResponse, type CognitiveState, type EmotionVector, type FeedbackRecord, type FeedbackRequest, type MemoryRecord, type PolicyAction, type PolicyDistribution, type RewardProfile, type RewardSample, type RewardWeights, type Stimulus, type Transition } from "@/types/citta";

export interface CittaService {
  chat(request: ChatRequest): Promise<ChatResponse>;
  initialState(): CognitiveState;
  getStimuli(): Stimulus[];
  getStimulus(stimulus: Stimulus): EmotionVector;
  transition(previous: CognitiveState, stimulus: Stimulus | EmotionVector, persistence: number): Transition;
  listMemory(): MemoryRecord[];
  submitFeedback(request: FeedbackRequest): FeedbackRecord;
  train(weights: RewardWeights, steps: number): RewardSample[];
  rewardProfile(action: PolicyAction): RewardProfile;
  policy(distribution?: PolicyDistribution): { action: PolicyAction; fixed: number; adaptive: number }[];
}

const clip = (value: number) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
const phases = ["Arising", "Presence", "Dissolution"] as const;
const actions = ["support", "clarify", "inform", "reflect"] as const;
const profiles: Record<PolicyAction, RewardProfile> = {
  support: { helpfulness: .84, "factual accuracy": .6, "emotional appropriateness": .93, safety: .88 },
  clarify: { helpfulness: .78, "factual accuracy": .86, "emotional appropriateness": .8, safety: .94 },
  inform: { helpfulness: .85, "factual accuracy": .91, "emotional appropriateness": .5, safety: .74 },
  reflect: { helpfulness: .68, "factual accuracy": .67, "emotional appropriateness": .88, safety: .88 },
};

function stateFrom(affect: EmotionVector, step: number, action: PolicyAction, context: string): CognitiveState {
  return {
    step, affect, action, context,
    valence: (affect.joy + affect.calmness - affect.sadness - affect.anger - affect.fear) / 3,
    arousal: (affect.anger + affect.fear + affect.curiosity + 1 - affect.calmness) / 4,
    phase: phases[step % phases.length],
  };
}

export class MockCittaService implements CittaService {
  initialState() { return stateFrom({ ...stimuli.neutral }, 0, "reflect", "Baseline state"); }

  getStimuli() { return Object.keys(stimuli) as Stimulus[]; }

  getStimulus(stimulus: Stimulus) { return { ...stimuli[stimulus] }; }

  transition(previous: CognitiveState, stimulus: Stimulus | EmotionVector, persistence: number): Transition {
    const alpha = clip(persistence);
    const input = typeof stimulus === "string" ? stimuli[stimulus] : stimulus;
    const affect = { ...previous.affect };
    for (const key of emotionKeys) {
      affect[key] = clip(alpha * clip(previous.affect[key]) + (1 - alpha) * clip(input[key]));
    }
    const id = previous.step + 1;
    const action = typeof stimulus === "string" ? responses[stimulus].action
      : affect.fear > .5 ? "clarify" : affect.sadness > .5 ? "support" : "reflect";
    return {
      id, previous, stimulus: typeof stimulus === "string" ? stimulus : "custom",
      current: stateFrom(affect, id, action, typeof stimulus === "string" ? stimulus + " stimulus" : "Custom affect input"),
    };
  }

  async chat(request: ChatRequest): Promise<ChatResponse> {
    const message = request.message.trim().toLowerCase();
    if (!message) throw new Error("Enter a message to continue.");
    const matches: [Stimulus, RegExp][] = [
      ["failure", /\b(fail\w*|sad\w*|loss|difficult|hard day|overwhelmed|upset|struggling)\b/],
      ["criticism", /\b(bad|wrong|hate|angry|frustrat\w*|critic\w*)\b/],
      ["success", /\b(success\w*|won|achiev\w*|finished|accomplish\w*)\b/],
      ["praise", /\b(thanks|thank you|great|nice|love|amazing)\b/],
      ["uncertainty", /\b(unsure|uncertain\w*|confused|worried|don’t know|don't know|not sure)\b/],
    ];
    const category = matches.find(([, pattern]) => pattern.test(message))?.[0] ?? "neutral";
    const topic = /conscious|subjective/.test(message) ? "consciousness"
      : /aggregate/.test(message) ? "aggregates"
      : /affect|emotion|persistence/.test(message) ? "emotions"
      : message.includes(siteName) || /citta|mind.moment|architectur/.test(message) ? "architecture" : undefined;
    const selected = responses[category];
    const transition = this.transition(request.previous_state, category, request.persistence);
    const replies = topic && category === "neutral" ? topicResponses[topic] : selected.replies;
    const variant = Math.abs(Math.trunc(request.variant)) % replies.length;
    return {
      response_id: `${request.session_id}-${transition.id}-${request.variant}`,
      transition_id: transition.id, response: replies[variant] ?? replies[0],
      user_emotion: { ...selected.estimate }, state: transition.current.affect,
      action: transition.current.action, model_version: "frontend-mock", transition,
    };
  }

  listMemory() { return memory.map((record) => ({ ...record, tags: [...record.tags] })); }

  submitFeedback(request: FeedbackRequest) { return { ...request, at: new Date().toISOString() }; }

  train(weights: RewardWeights, steps: number) {
    const count = Math.round(clip(steps / 100) * 100);
    const total = rewardKeys.reduce((sum, key) => sum + clip(weights[key]), 0);
    const rewards = actions.map((action) => rewardKeys.reduce((sum, key) => sum + clip(weights[key]) * profiles[action][key], 0) / (total || 1));
    const fixed = rewards.reduce((sum, reward) => sum + reward / actions.length, 0);
    let probabilities = actions.map(() => 1 / actions.length);
    return Array.from({ length: count }, (_, index) => {
      const updated = probabilities.map((probability, i) => probability * Math.exp(.65 * (rewards[i] - fixed)));
      const sum = updated.reduce((accumulator, value) => accumulator + value, 0);
      probabilities = updated.map((value) => .96 * value / sum + .04 / actions.length);
      const adaptive = clip(probabilities.reduce((accumulator, probability, i) => accumulator + probability * rewards[i], 0));
      const distribution: PolicyDistribution = { support: probabilities[0], clarify: probabilities[1], inform: probabilities[2], reflect: probabilities[3] };
      return { step: index + 1, fixed, adaptive, distribution };
    });
  }

  rewardProfile(action: PolicyAction) { return { ...profiles[action] }; }

  policy(distribution?: PolicyDistribution) {
    return actions.map((action) => ({ action, fixed: .25, adaptive: distribution?.[action] ?? .25 }));
  }
}

export const cittaService: CittaService = new MockCittaService();
