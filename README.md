# HA Custom Cards

A collection of custom Lovelace cards for [Home Assistant](https://www.home-assistant.io/), built with TypeScript + [Lit](https://lit.dev) and bundled into a single file by Rollup.

## Cards

| Card | Type | Description |
| --- | --- | --- |
| Example Card | `custom:example-card` | Shows an entity's icon, name and state. Includes a visual editor. |

## Installation

### HACS (recommended)

1. HACS → ⋮ → **Custom repositories** → add `https://github.com/CloodDev/ha-custom-cards`, category **Dashboard**.
2. Install **HA Custom Cards** and reload the browser.

### Manual

1. Download `ha-custom-cards.js` from the [latest release](https://github.com/CloodDev/ha-custom-cards/releases/latest).
2. Copy it to `<config>/www/ha-custom-cards.js`.
3. Settings → Dashboards → ⋮ → **Resources** → add `/local/ha-custom-cards.js` as a **JavaScript module**.

## Usage

```yaml
type: custom:example-card
entity: sun.sun
name: Sun          # optional
show_icon: true    # optional
```

## Development

```bash
npm install
npm run dev        # rebuild on change + serve dist/ on http://<your-ip>:5000
npm run build      # production (minified) build -> dist/ha-custom-cards.js
npm run lint
npm run typecheck
```

While developing, add `http://<your-ip>:5000/ha-custom-cards.js` as a dashboard resource (JavaScript module) and hard-refresh after changes.

### Adding a new card

1. Copy `src/cards/example-card/` to `src/cards/<my-card>/` and rename the element tags / classes.
2. Import it in `src/index.ts`.
3. Add it to the table above.

### Project layout

```
src/
  index.ts                 # entry point – imports every card
  types.ts                 # minimal Home Assistant types
  utils.ts                 # registerCustomCard, fireEvent helpers
  cards/
    example-card/
      example-card.ts      # the card
      example-card-editor.ts  # visual editor (uses HA's <ha-form>)
      config.ts            # config interface
```

### Releasing

Bump `version` in `package.json`, then create a GitHub release (e.g. `v0.2.0`). The **Release** workflow builds the bundle and attaches `ha-custom-cards.js` to the release, which is what HACS installs.

## License

MIT
