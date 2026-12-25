# HA Custom Cards

A collection of custom Lovelace cards for [Home Assistant](https://www.home-assistant.io/), built with TypeScript + [Lit](https://lit.dev) and bundled into a single file by Rollup.

## Cards

| Card | Type | Description |
| --- | --- | --- |
| Example Card | `custom:example-card` | Shows an entity's icon, name and state. Includes a visual editor. |
| Govee Light Card | `custom:govee-light-card` | On/off toggle, brightness slider and colour swatches/picker for a Govee (or any RGB) light. Includes a visual editor. |

## Installation

### Home Assistant Marketplace (recommended, HA 2026.11+)

1. Go to **Settings → Marketplace** (accept the community content notice on first visit).
2. ⋮ → **Repositories** → **Add** `https://github.com/CloodDev/ha-custom-cards`, category **Dashboard**. You'll be asked to connect GitHub if you haven't yet.
3. Open **HA Custom Cards**, click **Install**, and reload the browser.

The Marketplace adds the dashboard resource (`/local/community/ha-custom-cards/ha-custom-cards.js`) for you.

> On Home Assistant 2026.10 or older, the same steps work through HACS (HACS → ⋮ → **Custom repositories**). Existing HACS installs migrate to the Marketplace automatically when you upgrade.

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

```yaml
type: custom:govee-light-card
entity: light.govee_strip
name: Living Room LEDs   # optional
show_brightness: true    # optional
show_color: true         # optional
colors:                  # optional preset swatches
  - "#ff0000"
  - "#00ff00"
  - "#0000ff"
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

Releases are automatic. Every push to `main` runs the **Release** workflow, which:

1. bumps the version in `package.json` (patch by default, e.g. `0.1.0` → `0.1.1`),
2. commits and tags it (`chore(release): v0.1.1 [skip ci]`),
3. builds the bundle and publishes a GitHub release with `ha-custom-cards.js` attached — this is what the Marketplace installs (configured via `hacs.json`).

For a bigger bump, put `#minor` or `#major` in the commit message, or run the workflow manually (**Actions → Release → Run workflow**) and pick the bump type. Don't edit `version` by hand; run `git pull` after pushing to get the bump commit.

## License

MIT
