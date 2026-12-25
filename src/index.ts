import { version } from "../package.json";

// Import each card here so it is bundled into dist/ha-custom-cards.js
import "./cards/example-card/example-card";
import "./cards/govee-light/govee-light";

console.info(
  `%c HA-CUSTOM-CARDS %c v${version} `,
  "color: white; background: #03a9f4; font-weight: 700;",
  "color: #03a9f4; background: white; font-weight: 700;",
);
