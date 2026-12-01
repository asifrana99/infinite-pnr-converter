"use client";

import { useSyncExternalStore } from "react";
import { createPersistentStore } from "@/lib/browser/persistentStore";
import { DEFAULT_DISPLAY_OPTIONS, parseDisplayOptions, type DisplayOptions } from "@/lib/display/options";
import { DEFAULT_AGENCY, parseAgencyProfile, type AgencyProfile } from "@/lib/agency/profile";

export const displayStore = createPersistentStore<DisplayOptions>(
  "ij.displayOptions.v1",
  parseDisplayOptions,
  DEFAULT_DISPLAY_OPTIONS,
);
export const agencyStore = createPersistentStore<AgencyProfile>("ij.agency.v1", parseAgencyProfile, DEFAULT_AGENCY);

export function useDisplayOptions(): [DisplayOptions, (patch: Partial<DisplayOptions>) => void] {
  const value = useSyncExternalStore(displayStore.subscribe, displayStore.getSnapshot, displayStore.getServerSnapshot);
  return [value, (patch) => displayStore.set({ ...displayStore.getSnapshot(), ...patch })];
}

export function useAgencyProfile(): AgencyProfile {
  return useSyncExternalStore(agencyStore.subscribe, agencyStore.getSnapshot, agencyStore.getServerSnapshot);
}

const noop = () => () => {};
/** false during SSR and hydration, true afterwards. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}
