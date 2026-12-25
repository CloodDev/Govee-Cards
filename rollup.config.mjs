import resolve from "@rollup/plugin-node-resolve";
import typescript from "@rollup/plugin-typescript";
import terser from "@rollup/plugin-terser";
import json from "@rollup/plugin-json";
import serve from "rollup-plugin-serve";

const dev = process.env.SERVE === "true";

export default {
  input: "src/index.ts",
  output: {
    file: "dist/ha-custom-cards.js",
    format: "es",
    sourcemap: dev,
    inlineDynamicImports: true,
  },
  plugins: [
    typescript(),
    resolve({ extensions: [".ts", ".js", ".mjs"] }),
    json(),
    !dev && terser({ format: { comments: false } }),
    dev &&
      serve({
        contentBase: ["./dist"],
        host: "0.0.0.0",
        port: 5000,
        allowCrossOrigin: true,
        headers: { "Access-Control-Allow-Origin": "*" },
      }),
  ].filter(Boolean),
};
