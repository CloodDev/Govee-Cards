import type { LovelaceCardConfig } from "../../types";

export interface ExampleCardConfig extends LovelaceCardConfig {
  entity: string;
  name?: string;
  show_icon?: boolean;
}
