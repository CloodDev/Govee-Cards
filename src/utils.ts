import type { CustomCardEntry } from "./types";

/** Register a card so it shows up in the Lovelace "Add card" picker. */
export function registerCustomCard(entry: Omit<CustomCardEntry, "type"> & { type: string }): void {
  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === entry.type)) {
    window.customCards.push({ preview: true, ...entry });
  }
}

/** Fire a DOM event the way Home Assistant expects (e.g. "config-changed"). */
export function fireEvent<T>(node: HTMLElement, type: string, detail?: T): void {
  node.dispatchEvent(
    new CustomEvent(type, { detail, bubbles: true, composed: true }),
  );
}
