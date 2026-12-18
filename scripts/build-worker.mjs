// Bundles the Cloudflare Worker as Node-style code (Express's libraries need their Node builds,
// not the cut-down browser builds Cloudflare's own bundler would pick).
// CommonJS packages call require("fs") etc.; ESM output has no require, so builtins are
// rewritten to static "node:" imports through a tiny shim per module.
import { build } from "esbuild";
import { builtinModules } from "node:module";

const builtins = new Set(builtinModules.flatMap((m) => [m, `node:${m}`]));

await build({
  entryPoints: ["worker/index.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "es2022",
  outfile: "worker-dist/index.js",
  external: ["cloudflare:*"],
  logLevel: "warning",
  plugins: [{
    name: "node-builtins-as-esm",
    setup(b) {
      // "depd" (Express 4's deprecation helper) builds wrappers with new Function(), which Workers forbid.
      b.onResolve({ filter: /^depd$/ }, () => ({ path: "depd", namespace: "shim" }));
      b.onLoad({ filter: /.*/, namespace: "shim" }, () => ({
        contents: `module.exports = function depd() { const d = function () {}; d.function = (fn) => fn; d.property = () => {}; return d; };`,
        loader: "js"
      }));
      b.onResolve({ filter: /.*/ }, (args) => {
        if (!builtins.has(args.path)) return;
        const name = args.path.replace(/^node:/, "");
        // ESM importers can import the real module directly
        if (args.kind === "import-statement" || args.kind === "dynamic-import") return { path: `node:${name}`, external: true };
        return { path: name, namespace: "node-builtin" };
      });
      b.onLoad({ filter: /.*/, namespace: "node-builtin" }, (args) => ({
        contents: `import * as m from "node:${args.path}"; module.exports = m.default ?? m;`,
        loader: "js"
      }));
    }
  }]
});
console.log("worker-dist/index.js built");
