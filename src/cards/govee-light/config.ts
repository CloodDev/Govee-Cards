import type { LovelaceCardConfig } from "../../types";

export interface GoveeLightCardConfig extends LovelaceCardConfig {
  entity: string;
  name?: string;
  show_brightness?: boolean;
  show_color?: boolean;
}
