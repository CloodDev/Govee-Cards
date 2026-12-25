import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { HomeAssistant, LovelaceCardEditor } from "../../types";
import { fireEvent } from "../../utils";
import type { ExampleCardConfig } from "./config";

/** Schema rendered by HA's built-in <ha-form> component. */
const SCHEMA = [
  { name: "entity", required: true, selector: { entity: {} } },
  { name: "name", selector: { text: {} } },
  { name: "show_icon", selector: { boolean: {} } },
];

@customElement("example-card-editor")
export class ExampleCardEditor extends LitElement implements LovelaceCardEditor {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config?: ExampleCardConfig;

  public setConfig(config: ExampleCardConfig): void {
    this._config = config;
  }

  protected render() {
    if (!this.hass || !this._config) return nothing;
    return html`
      <ha-form
        .hass=${this.hass}
        .data=${{ show_icon: true, ...this._config }}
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
    "example-card-editor": ExampleCardEditor;
  }
}
