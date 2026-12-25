import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { HomeAssistant, LovelaceCardEditor } from "../../types";
import { fireEvent } from "../../utils";
import type { GoveeLightCardConfig } from "./config";

const SCHEMA = [
  { name: "entity", required: true, selector: { entity: { domain: "light" } } },
  { name: "name", selector: { text: {} } },
  { name: "show_brightness", selector: { boolean: {} } },
  { name: "show_color", selector: { boolean: {} } },
];

@customElement("govee-light-card-editor")
export class GoveeLightCardEditor extends LitElement implements LovelaceCardEditor {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config?: GoveeLightCardConfig;

  public setConfig(config: GoveeLightCardConfig): void {
    this._config = config;
  }

  protected render() {
    if (!this.hass || !this._config) return nothing;
    return html`
      <ha-form
        .hass=${this.hass}
        .data=${{ show_brightness: true, show_color: true, ...this._config }}
        .schema=${SCHEMA}
        .computeLabel=${(s: { name: string }) => s.name.replace(/_/g, " ")}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }

  private _valueChanged(ev: CustomEvent): void {
    fireEvent(this, "config-changed", { config: ev.detail.value });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "govee-light-card-editor": GoveeLightCardEditor;
  }
}
