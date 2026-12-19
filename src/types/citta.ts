export const emotionKeys = ["joy", "sadness", "anger", "fear", "curiosity", "calmness"] as const;
export type Emotion = (typeof emotionKeys)[number];
export type EmotionVector = Record<Emotion, number>;
export type Stimulus = "praise" | "criticism" | "success" | "failure" | "uncertainty" | "neutral";
export type PolicyAction = "support" | "clarify" | "inform" | "reflect";
export type CognitiveState = {
  step: number;
  affect: EmotionVector;
  valence: number;
  arousal: number;
  action: PolicyAction;
  context: string;
  phase: "Arising" | "Presence" | "Dissolution";
};
export type Transition = {
  id: number;
  stimulus: Stimulus | "custom";
  previous: CognitiveState;
  current: CognitiveState;
};
export type ChatRequest = {
  session_id: string;
  message: string;
  previous_state: CognitiveState;
  variant: number;
  persistence: number;
};
export type ChatResponse = {
  response_id: string;
  transition_id: number;
  response: string;
  user_emotion: Partial<EmotionVector>;
  state: EmotionVector;
  action: PolicyAction;
  model_version: string; source?:string; routing?:{intent?:string}; reference?:unknown;
  transition: Transition;
};
export type FeedbackRequest = { session_id: string; response_id: string; rating: "up" | "down" };
export type FeedbackRecord = FeedbackRequest & { at: string };
export type MemoryKind = "working" | "episodic" | "semantic";
export type MemoryRecord = { id: string; kind: MemoryKind; title: string; description: string; tags: string[]; timestamp: string; relevance: number };
export type ChatTurn = { id: string; message: string; reply?: ChatResponse; variant: number };
export type Session = { id: string; title: string; turns: ChatTurn[] };
export const rewardKeys = ["helpfulness", "factual accuracy", "emotional appropriateness", "safety"] as const;
export type RewardWeights = Record<(typeof rewardKeys)[number], number>;
export type RewardProfile = RewardWeights;
export type PolicyDistribution = Record<PolicyAction, number>;
export type RewardSample = { step: number; fixed: number; adaptive: number; distribution: PolicyDistribution };
