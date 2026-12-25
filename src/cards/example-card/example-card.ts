import { LitElement, html, css, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { HomeAssistant, LovelaceCard, LovelaceCardEditor } from "../../types";
import { registerCustomCard } from "../../utils";
import type { ExampleCardConfig } from "./config";
import "./example-card-editor";

const CARD_TYPE = "example-card";

registerCustomCard({
  type: CARD_TYPE,
  name: "Example Card",
  description: "A starter card showing an entity's state.",
});

@customElement(CARD_TYPE)
export class ExampleCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config?: ExampleCardConfig;

  /** Used by the visual editor. */
  public static getConfigElement(): LovelaceCardEditor {
    return document.createElement(`${CARD_TYPE}-editor`) as LovelaceCardEditor;
  }

  /** Default config when the card is added from the picker. */
  public static getStubConfig(hass: HomeAssistant): Partial<ExampleCardConfig> {
    const entity = Object.keys(hass.states).find((id) => id.startsWith("sun.")) ??
      Object.keys(hass.states)[0];
    return { entity };
  }

  public setConfig(config: ExampleCardConfig): void {
    if (!config.entity) {
      throw new Error("You need to define an entity");
    }
    this._config = config;
  }

  public getCardSize(): number {
    return 2;
  }

  /** Only re-render when the configured entity changes. */
  protected shouldUpdate(changed: PropertyValues): boolean {
    if (changed.has("_config")) return true;
    const oldHass = changed.get("hass") as HomeAssistant | undefined;
    if (!oldHass || !this._config) return true;
    return oldHass.states[this._config.entity] !== this.hass?.states[this._config.entity];
  }

  protected render() {
    if (!this._config || !this.hass) return nothing;

    const stateObj = this.hass.states[this._config.entity];
    if (!stateObj) {
      return html`<ha-card><div class="warning">Entity not found: ${this._config.entity}</div></ha-card>`;
    }

    const name = this._config.name ?? stateObj.attributes.friendly_name ?? stateObj.entity_id;
    const unit = stateObj.attributes.unit_of_measurement ?? "";

    return html`
      <ha-card>
        <div class="content">
          ${this._config.show_icon !== false
            ? html`<ha-state-icon .hass=${this.hass} .stateObj=${stateObj}></ha-state-icon>`
            : nothing}
          <div class="info">
            <span class="name">${name}</span>
            <span class="state">${stateObj.state} ${unit}</span>
          </div>
        </div>
      </ha-card>
    `;
  }

  static styles = css`
    .content {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 16px;
    }
    ha-state-icon {
      --mdc-icon-size: 40px;
      color: var(--state-icon-color, var(--primary-color));
    }
    .info {
      display: flex;
      flex-direction: column;
    }
    .name {
      color: var(--secondary-text-color);
    }
    .state {
      font-size: 1.6em;
      color: var(--primary-text-color);
    }
    .warning {
      padding: 16px;
      color: var(--error-color);
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "example-card": ExampleCard;
  }
}
