"use client";

import { useSyncExternalStore } from "react";
import { useCitta } from "@/store/citta-store";

const emptySubscription = () => () => {};

export function useClientReady() {
  return useSyncExternalStore(emptySubscription, () => true, () => false);
}

const query = "(prefers-reduced-motion: reduce)";
function subscribe(callback: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
export function useMotionAllowed() {
  const system = useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => true);
  const reduced = useCitta((store) => store.settings.reducedMotion);
  return !system && !reduced;
}
