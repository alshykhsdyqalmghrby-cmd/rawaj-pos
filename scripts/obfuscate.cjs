// Obfuscates the bundled Express backend (dist/server.cjs) after the normal
// esbuild bundle step, as a deterrent against casually reading the server's
// business logic (pricing, licensing/activation checks, etc.) straight out of
// the installed app folder. This is a real, meaningful raise of the bar for
// casual copying - but, like any client-side/local-install protection, it is
// not a guarantee: a determined person (or a tool, including an AI model)
// with the installed files and enough time can still deobfuscate or trace
// the logic. There is no local-only technique that makes that truly
// impossible; the honest ceiling for a desktop app's bundled code is "harder
// to casually read," not "impossible to copy."
const fs = require("fs");
const path = require("path");
const JavaScriptObfuscator = require("javascript-obfuscator");

const target = path.join(__dirname, "..", "dist", "server.cjs");
if (!fs.existsSync(target)) {
  console.error("[obfuscate] dist/server.cjs not found - run the build step first.");
  process.exit(1);
}

const source = fs.readFileSync(target, "utf8");
const result = JavaScriptObfuscator.obfuscate(source, {
  compact: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.75,
  deadCodeInjection: true,
  deadCodeInjectionThreshold: 0.3,
  stringArray: true,
  stringArrayEncoding: ["base64"],
  stringArrayThreshold: 0.85,
  identifierNamesGenerator: "hexadecimal",
  renameGlobals: false,
  selfDefending: true,
  disableConsoleOutput: false,
  numbersToExpressions: true,
  simplify: true,
  splitStrings: true,
  splitStringsChunkLength: 8,
  transformObjectKeys: true,
  // Keep this modest: a server-side Node bundle is already not read by a
  // browser, so there is no payload-size pressure forcing a lighter preset.
});

fs.writeFileSync(target, result.getObfuscatedCode(), "utf8");
console.log(`[obfuscate] dist/server.cjs obfuscated (${(fs.statSync(target).size / 1024).toFixed(0)} KB).`);
