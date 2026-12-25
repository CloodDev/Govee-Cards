import { LitElement, html, css, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { HassEntity, HomeAssistant, LovelaceCard, LovelaceCardEditor } from "../../types";
import { registerCustomCard } from "../../utils";
import type { GoveeLightCardConfig } from "./config";
import "./govee-light-editor";

const CARD_TYPE = "govee-light-card";
const COLOR_MODES = ["hs", "xy", "rgb", "rgbw", "rgbww"];
const BRIGHTNESS_MODES = [...COLOR_MODES, "brightness", "color_temp", "white"];
/** Keep the dragged value briefly so sliders don't jump back before HA reports the new state. */
const SETTLE_MS = 1500;

registerCustomCard({
  type: CARD_TYPE,
  name: "Govee Light Card",
  description: "Control a Govee (or any RGB) light: on/off, colour and brightness.",
});

@customElement(CARD_TYPE)
export class GoveeLightCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config?: GoveeLightCardConfig;
  /** Values while the user is dragging a slider (override entity state). */
  @state() private _dragBrightness?: number;
  @state() private _dragHue?: number;

  private _brightnessTimer?: number;
  private _hueTimer?: number;

  public static getConfigElement(): LovelaceCardEditor {
    return document.createElement(`${CARD_TYPE}-editor`) as LovelaceCardEditor;
  }

  public static getStubConfig(hass: HomeAssistant): Partial<GoveeLightCardConfig> {
    const lights = Object.keys(hass.states).filter((id) => id.startsWith("light."));
    const entity = lights.find((id) => id.includes("govee")) ?? lights[0] ?? "";
    return { entity };
  }

  public setConfig(config: GoveeLightCardConfig): void {
    if (!config.entity) throw new Error("You need to define an entity");
    if (!config.entity.startsWith("light.")) throw new Error("Entity must be a light");
    this._config = config;
  }

  public getCardSize(): number {
    return 3;
  }

  protected shouldUpdate(changed: PropertyValues): boolean {
    if (changed.has("_config") || changed.has("_dragBrightness") || changed.has("_dragHue")) {
      return true;
    }
    const oldHass = changed.get("hass") as HomeAssistant | undefined;
    if (!oldHass || !this._config) return true;
    return oldHass.states[this._config.entity] !== this.hass?.states[this._config.entity];
  }

  // ---- helpers ------------------------------------------------------------

  private _modes(stateObj: HassEntity): string[] {
    return stateObj.attributes.supported_color_modes ?? [];
  }

  private _supportsColor(stateObj: HassEntity): boolean {
    return this._modes(stateObj).some((m) => COLOR_MODES.includes(m));
  }

  private _supportsBrightness(stateObj: HassEntity): boolean {
    return this._modes(stateObj).some((m) => BRIGHTNESS_MODES.includes(m));
  }

  private _brightnessPct(stateObj: HassEntity): number {
    const b = stateObj.attributes.brightness;
    return typeof b === "number" ? Math.max(1, Math.round((b / 255) * 100)) : 0;
  }

  private _hue(stateObj: HassEntity): number {
    const hs = stateObj.attributes.hs_color;
    return Array.isArray(hs) && typeof hs[0] === "number" ? Math.round(hs[0]) : 0;
  }

  private _accent(stateObj: HassEntity): string {
    if (stateObj.state !== "on") return "var(--disabled-text-color, #888)";
    if (this._dragHue !== undefined) return `hsl(${this._dragHue}, 100%, 50%)`;
    const rgb = stateObj.attributes.rgb_color;
    return Array.isArray(rgb) && rgb.length === 3
      ? `rgb(${rgb.join(",")})`
      : "var(--state-light-on-color, #ffc107)";
  }

  private _turnOn(data: Record<string, unknown> = {}): void {
    this.hass?.callService("light", "turn_on", { entity_id: this._config!.entity, ...data });
  }

  // ---- event handlers -----------------------------------------------------

  private _toggle(): void {
    this.hass?.callService("light", "toggle", { entity_id: this._config!.entity });
  }

  private _onBrightnessInput(ev: Event): void {
    clearTimeout(this._brightnessTimer);
    this._dragBrightness = Number((ev.target as HTMLInputElement).value);
  }

  private _onBrightnessChange(ev: Event): void {
    this._turnOn({ brightness_pct: Number((ev.target as HTMLInputElement).value) });
    this._brightnessTimer = window.setTimeout(() => (this._dragBrightness = undefined), SETTLE_MS);
  }

  private _onHueInput(ev: Event): void {
    clearTimeout(this._hueTimer);
    this._dragHue = Number((ev.target as HTMLInputElement).value);
  }

  private _onHueChange(ev: Event): void {
    this._turnOn({ hs_color: [Number((ev.target as HTMLInputElement).value), 100] });
    this._hueTimer = window.setTimeout(() => (this._dragHue = undefined), SETTLE_MS);
  }

  // ---- render -------------------------------------------------------------

  protected render() {
    if (!this._config || !this.hass) return nothing;

    const stateObj = this.hass.states[this._config.entity];
    if (!stateObj) {
      return html`<ha-card><div class="warning">Entity not found: ${this._config.entity}</div></ha-card>`;
    }

    const isOn = stateObj.state === "on";
    const unavailable = stateObj.state === "unavailable";
    const name = this._config.name ?? stateObj.attributes.friendly_name ?? stateObj.entity_id;
    const brightness = this._dragBrightness ?? this._brightnessPct(stateObj);
    const hue = this._dragHue ?? this._hue(stateObj);
    const stateText = unavailable ? "Unavailable" : isOn ? (brightness ? `On · ${brightness}%` : "On") : "Off";

    const showBrightness = this._config.show_brightness !== false && this._supportsBrightness(stateObj);
    const showColor = this._config.show_color !== false && this._supportsColor(stateObj);

    return html`
      <ha-card style="--accent: ${this._accent(stateObj)}">
        <div class="header">
          <button class="icon-btn" @click=${this._toggle} ?disabled=${unavailable} title="Toggle">
            <ha-state-icon .hass=${this.hass} .stateObj=${stateObj}></ha-state-icon>
          </button>
          <div class="info">
            <span class="name">${name}</span>
            <span class="state">${stateText}</span>
          </div>
          <label class="switch">
            <input type="checkbox" .checked=${isOn} ?disabled=${unavailable} @change=${this._toggle} />
            <span class="track"><span class="thumb"></span></span>
          </label>
        </div>

        ${showBrightness
          ? html`
              <input
                class="slider brightness"
                type="range"
                min="1"
                max="100"
                aria-label="Brightness"
                .value=${String(brightness || 1)}
                style="--pct: ${isOn ? brightness : 0}%"
                ?disabled=${unavailable}
                @input=${this._onBrightnessInput}
                @change=${this._onBrightnessChange}
              />
            `
          : nothing}
        ${showColor
          ? html`
              <input
                class="slider hue"
                type="range"
                min="0"
                max="360"
                aria-label="Colour"
                .value=${String(hue)}
                style="--hue: ${hue}"
                ?disabled=${unavailable}
                @input=${this._onHueInput}
                @change=${this._onHueChange}
              />
            `
          : nothing}
      </ha-card>
    `;
  }

  static styles = css`
    ha-card {
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 4px;
    }
    .icon-btn {
      flex: none;
      width: 48px;
      height: 48px;
      border-radius: 50%;
      border: none;
      cursor: pointer;
      display: grid;
      place-items: center;
      background: color-mix(in srgb, var(--accent) 20%, transparent);
      transition: background 0.3s;
    }
    .icon-btn ha-state-icon {
      --mdc-icon-size: 28px;
      color: var(--accent);
    }
    .info {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .name {
      font-weight: 500;
      color: var(--primary-text-color);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .state {
      font-size: 0.9em;
      color: var(--secondary-text-color);
    }

    /* toggle switch */
    .switch {
      position: relative;
      flex: none;
      cursor: pointer;
    }
    .switch input {
      position: absolute;
      opacity: 0;
      width: 0;
      height: 0;
    }
    .track {
      display: block;
      width: 46px;
      height: 26px;
      border-radius: 13px;
      background: var(--disabled-color, #bdbdbd);
      position: relative;
      transition: background 0.25s;
    }
    .thumb {
      position: absolute;
      top: 3px;
      left: 3px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
      transition: transform 0.25s;
    }
    .switch input:checked + .track {
      background: var(--accent);
    }
    .switch input:checked + .track .thumb {
      transform: translateX(20px);
    }
    .switch input:disabled + .track {
      opacity: 0.5;
      cursor: not-allowed;
    }

    /* Home Assistant style sliders (like the tile card / more-info controls) */
    .slider {
      -webkit-appearance: none;
      appearance: none;
      width: 100%;
      height: 42px;
      margin: 0;
      border-radius: 12px;
      outline: none;
      cursor: pointer;
      overflow: hidden;
    }
    .slider:focus-visible {
      box-shadow: 0 0 0 2px var(--primary-text-color);
    }
    .slider:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 4px;
      height: 22px;
      border-radius: 2px;
      background: #fff;
      box-shadow: 0 0 3px rgba(0, 0, 0, 0.5);
    }
    .slider::-moz-range-thumb {
      width: 4px;
      height: 22px;
      border: none;
      border-radius: 2px;
      background: #fff;
      box-shadow: 0 0 3px rgba(0, 0, 0, 0.5);
    }

    .brightness {
      background: linear-gradient(
        to right,
        var(--accent) 0%,
        var(--accent) var(--pct),
        color-mix(in srgb, var(--accent) 20%, transparent) var(--pct)
      );
    }

    .hue {
      background: linear-gradient(
        to right,
        hsl(0, 100%, 50%),
        hsl(60, 100%, 50%),
        hsl(120, 100%, 50%),
        hsl(180, 100%, 50%),
        hsl(240, 100%, 50%),
        hsl(300, 100%, 50%),
        hsl(360, 100%, 50%)
      );
    }
    .hue::-webkit-slider-thumb {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      border: 3px solid #fff;
      background: hsl(var(--hue), 100%, 50%);
    }
    .hue::-moz-range-thumb {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      border: 3px solid #fff;
      background: hsl(var(--hue), 100%, 50%);
    }

    .warning {
      color: var(--error-color);
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "govee-light-card": GoveeLightCard;
  }
}
