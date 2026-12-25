import { LitElement, html, css, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { HassEntity, HomeAssistant, LovelaceCard, LovelaceCardEditor } from "../../types";
import { registerCustomCard } from "../../utils";
import { DEFAULT_COLORS, type GoveeLightCardConfig } from "./config";
import "./govee-light-editor";

const CARD_TYPE = "govee-light-card";
const COLOR_MODES = ["hs", "xy", "rgb", "rgbw", "rgbww"];
const BRIGHTNESS_MODES = [...COLOR_MODES, "brightness", "color_temp", "white"];

registerCustomCard({
  type: CARD_TYPE,
  name: "Govee Light Card",
  description: "Control a Govee (or any RGB) light: on/off, colour and brightness.",
});

type RGB = [number, number, number];

const hexToRgb = (hex: string): RGB => {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const rgbToHex = ([r, g, b]: RGB): string =>
  "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

@customElement(CARD_TYPE)
export class GoveeLightCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config?: GoveeLightCardConfig;
  /** Brightness % while the user is dragging the slider (overrides entity state). */
  @state() private _dragBrightness?: number;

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
    if (changed.has("_config") || changed.has("_dragBrightness")) return true;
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

  private _currentRgb(stateObj: HassEntity): RGB | undefined {
    const rgb = stateObj.attributes.rgb_color;
    return Array.isArray(rgb) && rgb.length === 3 ? (rgb as RGB) : undefined;
  }

  private _turnOn(data: Record<string, unknown> = {}): void {
    this.hass?.callService("light", "turn_on", { entity_id: this._config!.entity, ...data });
  }

  // ---- event handlers -----------------------------------------------------

  private _toggle(): void {
    this.hass?.callService("light", "toggle", { entity_id: this._config!.entity });
  }

  private _onBrightnessInput(ev: Event): void {
    this._dragBrightness = Number((ev.target as HTMLInputElement).value);
  }

  private _onBrightnessChange(ev: Event): void {
    const pct = Number((ev.target as HTMLInputElement).value);
    this._turnOn({ brightness_pct: pct });
    // Keep the dragged value briefly so the slider doesn't jump back before HA updates.
    setTimeout(() => (this._dragBrightness = undefined), 1500);
  }

  private _setColor(hex: string): void {
    this._turnOn({ rgb_color: hexToRgb(hex) });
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
    const rgb = this._currentRgb(stateObj);
    const accent = isOn ? (rgb ? `rgb(${rgb.join(",")})` : "var(--state-light-on-color, #ffc107)") : "var(--disabled-text-color, #888)";
    const brightness = this._dragBrightness ?? this._brightnessPct(stateObj);
    const stateText = unavailable ? "Unavailable" : isOn ? (brightness ? `On · ${brightness}%` : "On") : "Off";

    const showBrightness = this._config.show_brightness !== false && this._supportsBrightness(stateObj);
    const showColor = this._config.show_color !== false && this._supportsColor(stateObj);
    const colors = this._config.colors?.length ? this._config.colors : DEFAULT_COLORS;
    const currentHex = rgb ? rgbToHex(rgb) : "#ffffff";

    return html`
      <ha-card style="--accent: ${accent}" class=${isOn ? "on" : "off"}>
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
              <div class="row">
                <ha-icon icon="mdi:brightness-6"></ha-icon>
                <input
                  class="brightness"
                  type="range"
                  min="1"
                  max="100"
                  .value=${String(brightness || 1)}
                  style="--pct: ${brightness}%"
                  ?disabled=${unavailable}
                  @input=${this._onBrightnessInput}
                  @change=${this._onBrightnessChange}
                />
                <span class="pct">${isOn ? `${brightness}%` : "–"}</span>
              </div>
            `
          : nothing}

        ${showColor
          ? html`
              <div class="colors">
                ${colors.map(
                  (c) => html`<button
                    class="swatch ${isOn && currentHex.toLowerCase() === c.toLowerCase() ? "active" : ""}"
                    style="background: ${c}"
                    title=${c}
                    ?disabled=${unavailable}
                    @click=${() => this._setColor(c)}
                  ></button>`,
                )}
                <label class="swatch custom" title="Custom colour">
                  <ha-icon icon="mdi:palette"></ha-icon>
                  <input
                    type="color"
                    .value=${currentHex}
                    ?disabled=${unavailable}
                    @change=${(e: Event) => this._setColor((e.target as HTMLInputElement).value)}
                  />
                </label>
              </div>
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
      gap: 16px;
    }
    .header {
      display: flex;
      align-items: center;
      gap: 12px;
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
      color: var(--accent);
      background: color-mix(in srgb, var(--accent) 20%, transparent);
      transition: background 0.3s, color 0.3s;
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

    /* brightness */
    .row {
      display: flex;
      align-items: center;
      gap: 12px;
      color: var(--secondary-text-color);
    }
    .pct {
      width: 3em;
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    .brightness {
      flex: 1;
      -webkit-appearance: none;
      appearance: none;
      height: 10px;
      border-radius: 5px;
      outline: none;
      cursor: pointer;
      background: linear-gradient(
        to right,
        var(--accent) 0%,
        var(--accent) var(--pct),
        var(--divider-color, rgba(127, 127, 127, 0.3)) var(--pct)
      );
    }
    .brightness::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #fff;
      border: 2px solid var(--accent);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
    }
    .brightness::-moz-range-thumb {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #fff;
      border: 2px solid var(--accent);
    }

    /* colours */
    .colors {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .swatch {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 2px solid var(--divider-color, rgba(127, 127, 127, 0.3));
      cursor: pointer;
      padding: 0;
      transition: transform 0.15s;
    }
    .swatch:hover:not(:disabled) {
      transform: scale(1.12);
    }
    .swatch.active {
      outline: 3px solid var(--primary-text-color);
      outline-offset: 2px;
    }
    .swatch.custom {
      position: relative;
      display: grid;
      place-items: center;
      box-sizing: border-box;
      background: conic-gradient(red, yellow, lime, aqua, blue, magenta, red);
      color: #fff;
      --mdc-icon-size: 18px;
    }
    .swatch.custom input {
      position: absolute;
      inset: 0;
      opacity: 0;
      cursor: pointer;
      width: 100%;
      height: 100%;
    }
    button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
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
