import { useSyncExternalStore } from "react";
import { store, type UiState } from "../state/store";

/** Subscribe to one slice of UI state. Re-renders only when it changes. */
export function useUi<T>(select: (s: UiState) => T): T {
  return useSyncExternalStore(
    store.subscribe,
    () => select(store.get()),
    () => select(store.getServer()),
  );
}
