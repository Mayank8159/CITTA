"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { cittaService } from "@/lib/citta-service";
import type { EmotionVector, FeedbackRecord, FeedbackRequest, RewardSample, RewardWeights, Session, Stimulus, Transition } from "@/types/citta";

type Settings = { theme: "dark" | "light"; reducedMotion: boolean; typing: boolean; persistence: number; speed: number };
const defaults: Settings = { theme: "dark", reducedMotion: false, typing: true, persistence: .65, speed: 1 };
export const defaultWeights: RewardWeights = { helpfulness: .8, "factual accuracy": .9, "emotional appropriateness": .65, safety: 1 };
const makeId = () => Array.from(globalThis.crypto.getRandomValues(new Uint32Array(4)), (value) => value.toString(16).padStart(8, "0")).join("");
const makeSession = (): Session => ({ id: makeId(), title: "New conversation", turns: [] });
const defaultData = () => ({
  settings: defaults, sessions: [] as Session[], activeId: null as string | null,
  feedback: [] as FeedbackRecord[], hiddenMemory: [] as string[], transitions: [] as Transition[],
  stimulus: "neutral" as Stimulus, weights: defaultWeights, rewards: [] as RewardSample[],
});
type Store = ReturnType<typeof defaultData> & {
  updateSettings: (settings: Partial<Settings>) => void;
  newSession: () => string;
  selectSession: (id: string) => void;
  clearSession: (id: string) => void;
  clearSessions: () => void;
  send: (message: string, sessionId?: string) => Promise<void>;
  regenerate: (sessionId: string, turnId: string) => Promise<void>;
  rate: (request: FeedbackRequest) => void;
  hideMemory: (id: string) => void;
  resetMemory: () => void;
  setStimulus: (value: Stimulus) => void;
  step: (value?: Stimulus | EmotionVector) => void;
  resetSimulation: () => void;
  setWeights: (weights: RewardWeights) => void;
  train: (steps: number) => void;
  resetTraining: () => void;
  resetAll: () => void;
};
const pending = new Set<string>();
export const useCitta = create<Store>()(persist((set, get) => ({
  ...defaultData(),
  updateSettings: (update) => set(({ settings }) => ({ settings: { ...settings, ...update } })),
  newSession: () => {
    const session = makeSession();
    set(({ sessions }) => ({ sessions: [session, ...sessions], activeId: session.id }));
    return session.id;
  },
  selectSession: (activeId) => set({ activeId }),
  clearSession: (id) => set(({ sessions, feedback }) => ({
    sessions: sessions.map((session) => session.id === id ? { ...session, turns: [], title: "New conversation" } : session),
    feedback: feedback.filter((record) => record.session_id !== id),
  })),
  clearSessions: () => set({ sessions: [], activeId: null, feedback: [] }),
  send: async (message, sessionId) => {
    const value = message.trim().slice(0, 2000);
    if (!value) return;
    const id = sessionId ?? get().newSession();
    const session = get().sessions.find((item) => item.id === id);
    if (!session || pending.has(id)) return;
    const previous = session.turns.at(-1)?.reply?.transition.current ?? cittaService.initialState();
    pending.add(id);
    try {
      const reply = await cittaService.chat({ session_id: id, message: value, previous_state: previous, variant: 0, persistence: get().settings.persistence });
      set(({ sessions }) => ({ sessions: sessions.map((item) => item === session
        ? { ...item, title: item.turns.length ? item.title : value.slice(0, 42), turns: [...item.turns, { id: makeId(), message: value, reply, variant: 0 }] } : item) }));
    } finally { pending.delete(id); }
  },
  regenerate: async (id, turnId) => {
    const session = get().sessions.find((item) => item.id === id);
    const turn = session?.turns.at(-1);
    if (!session || !turn?.reply || turn.id !== turnId || pending.has(id)) return;
    pending.add(id);
    try {
      const variant = turn.variant + 1;
      const reply = await cittaService.chat({ session_id: id, message: turn.message, previous_state: turn.reply.transition.previous, variant, persistence: get().settings.persistence });
      set(({ sessions }) => ({ sessions: sessions.map((item) => item === session
        ? { ...item, turns: [...item.turns.slice(0, -1), { ...turn, reply, variant }] } : item) }));
    } finally { pending.delete(id); }
  },
  rate: (request) => set(({ feedback }) => ({ feedback: [cittaService.submitFeedback(request), ...feedback.filter((item) => item.response_id !== request.response_id)].slice(0, 200) })),
  hideMemory: (id) => set(({ hiddenMemory }) => ({ hiddenMemory: [...hiddenMemory, id] })),
  resetMemory: () => set({ hiddenMemory: [] }),
  setStimulus: (stimulus) => set({ stimulus }),
  step: (value) => set(({ transitions, settings, stimulus }) => ({
    transitions: [...transitions, cittaService.transition(transitions.at(-1)?.current ?? cittaService.initialState(), value ?? stimulus, settings.persistence)].slice(-60),
  })),
  resetSimulation: () => set({ transitions: [] }),
  setWeights: (weights) => set({ weights, rewards: [] }),
  train: (steps) => set(({ weights }) => ({ rewards: cittaService.train(weights, steps) })),
  resetTraining: () => set({ weights: defaultWeights, rewards: [] }),
  resetAll: () => set(defaultData()),
}), { name: "citta-local-v1", skipHydration: true }));
