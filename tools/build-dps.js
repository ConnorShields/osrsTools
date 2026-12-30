// Rebuilds dps/dps.js from the OSRS Wiki's DPS calculator. Do this after game updates to get new items and bosses:
//   git clone https://github.com/weirdgloop/osrs-dps-calc
//   cd osrs-dps-calc && npm install --no-save --ignore-scripts --no-package-lock esbuild d3-array lodash.mergewith
//   node tools/build-dps.js path/to/osrs-dps-calc
const fs = require("fs");
const path = require("path");

const calculator = path.resolve(process.argv[2]);
const out = path.join(__dirname, "..", "dps");
const { build } = require(path.join(calculator, "node_modules", "esbuild"));

// The calculator's pictures and web page parts aren't needed
const skipPage = {
  name: "skip-page",
  setup({ onResolve, onLoad }) {
    onResolve({ filter: /\.png$|^next\/|^axios$/ }, ({ path: file }) => ({ path: file, namespace: "skipped" }));
    onLoad({ filter: /.*/, namespace: "skipped" }, () => ({ contents: "module.exports = {};" }));
  },
};

build({
  entryPoints: [path.join(__dirname, "dps", "worker.ts")],
  outfile: path.join(out, "dps.js"),
  bundle: true,
  minify: true,
  format: "iife",
  alias: { "@/public": path.join(calculator, "public"), "@": path.join(calculator, "src") },
  nodePaths: [path.join(calculator, "node_modules")],
  define: { "process.env": '{"NODE_ENV":"production"}' },
  banner: { js: "// Built from https://github.com/weirdgloop/osrs-dps-calc and tools/dps/worker.ts. GPL-3.0: see LICENSE." },
  plugins: [skipPage],
  logLevel: "info",
}).then(() => fs.copyFileSync(path.join(calculator, "LICENSE"), path.join(out, "LICENSE")));
