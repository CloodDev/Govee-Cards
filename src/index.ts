import { version } from "../package.json";

// Import each card here so it is bundled into dist/govee-cards.js
import "./cards/govee-light/govee-light";

console.info(
  `%c GOVEE-CARDS %c v${version} `,
  "color: white; background: #03a9f4; font-weight: 700;",
  "color: #03a9f4; background: white; font-weight: 700;",
);
