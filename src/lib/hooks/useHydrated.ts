"use client";

import { useSyncExternalStore } from "react";

function subscribe(onStoreChange: () => void) {
  // Trigger exactly one re-render after the first client commit.
  const id = setTimeout(onStoreChange, 0);
  return () => clearTimeout(id);
}

export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
