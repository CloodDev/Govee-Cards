import type { LovelaceCardConfig } from "../../types";

export interface GoveeLightCardConfig extends LovelaceCardConfig {
  entity: string;
  name?: string;
  show_brightness?: boolean;
  show_color?: boolean;
  /** Preset colour swatches as hex strings, e.g. ["#ff0000", "#00ff00"]. */
  colors?: string[];
}

export const DEFAULT_COLORS = [
  "#ff3b30",
  "#ff9500",
  "#ffcc00",
  "#34c759",
  "#00c7be",
  "#007aff",
  "#5856d6",
  "#af52de",
  "#ff2d55",
  "#ffffff",
];
