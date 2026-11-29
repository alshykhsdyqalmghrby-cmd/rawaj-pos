"use strict";

/**
 * prepare-electron.cjs
 *
 * Run this AFTER copying the project files from Google AI Studio and BEFORE building the installer:
 *
 *     node scripts/prepare-electron.cjs
 *     npm install
 *     npm run electron:build
 *
 * AI Studio's package.json / server.ts know nothing about Electron, so copying them over your local
 * files removes the Electron setup. This script puts it back (safe to run many times).
 * It keeps YOUR version number and the dependencies that AI Studio added.
 */

const fs = require("fs");
const path = require("path");

const root = process.cwd();
const pkgPath = path.join(root, "package.json");
const serverPath = path.join(root, "server.ts");

let problems = 0;
const ok = (m) => console.log("  [OK]   " + m);
const fix = (m) => console.log("  [FIXED] " + m);
const bad = (m) => {
  problems++;
  console.log("  [ERROR] " + m);
};

/* ---------------------------------------------------------- package.json */

console.log("\n== package.json ==");
if (!fs.existsSync(pkgPath)) {
  bad("package.json not found. Run this script from the project folder.");
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
pkg.dependencies = pkg.dependencies || {};
pkg.devDependencies = pkg.devDependencies || {};
pkg.scripts = pkg.scripts || {};

// Only what server.cjs needs at runtime goes into the installer
const RUNTIME = {
  express: "^4.21.2",
  dotenv: "^17.2.3",
  stripe: "^22.2.0",
  "@google/genai": "^2.4.0"
};

let changed = false;
const set = (obj, key, value, label) => {
  if (JSON.stringify(obj[key]) !== JSON.stringify(value)) {
    obj[key] = value;
    changed = true;
    fix(label || key);
  }
};

// 1) Move front-end/build-only packages out of "dependencies" (keeps the installer small)
for (const name of Object.keys(pkg.dependencies)) {
  if (!(name in RUNTIME)) {
    if (!pkg.devDependencies[name]) pkg.devDependencies[name] = pkg.dependencies[name];
    delete pkg.dependencies[name];
    changed = true;
    fix(`moved "${name}" to devDependencies`);
  }
}
for (const [name, ver] of Object.entries(RUNTIME)) {
  if (!pkg.dependencies[name]) {
    pkg.dependencies[name] = pkg.devDependencies[name] || ver;
    delete pkg.devDependencies[name];
    changed = true;
    fix(`"${name}" set as runtime dependency`);
  }
}

// 2) Dev tools needed to build the installer
const DEV_TOOLS = { electron: "^34.5.8", "electron-builder": "^25.1.8", "cross-env": "^7.0.3", esbuild: "^0.25.0", tsx: "^4.21.0" };
for (const [name, ver] of Object.entries(DEV_TOOLS)) {
  if (!pkg.devDependencies[name]) {
    pkg.devDependencies[name] = ver;
    changed = true;
    fix(`added devDependency "${name}"`);
  }
}

// 3) Metadata + entry file + scripts
if (!pkg.name) set(pkg, "name", "barqpos");
set(pkg, "productName", "BarqPOS", "productName");
if (!pkg.description) set(pkg, "description", "BARQ POS - نظام نقاط البيع والكاشير", "description");
if (!pkg.author) set(pkg, "author", "BarqPOS", "author");
set(pkg, "main", "electron/main.cjs", 'main -> "electron/main.cjs"');

set(
  pkg.scripts,
  "build",
  "vite build && esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs",
  "script: build"
);
set(pkg.scripts, "start", "cross-env NODE_ENV=production node dist/server.cjs", "script: start");
set(pkg.scripts, "electron:start", "npm run build && electron .", "script: electron:start");
set(pkg.scripts, "electron:build", "npm run build && electron-builder", "script: electron:build");

// 4) electron-builder configuration
set(
  pkg,
  "build",
  {
    appId: "com.barqpos.app",
    productName: "BarqPOS",
    directories: { output: "release" },
    asar: true,
    files: ["dist/**/*", "!dist/**/*.map", "electron/**/*", "build/icon.ico", "package.json"],
    win: {
      target: [{ target: "nsis", arch: ["x64"] }],
      artifactName: "${productName} Setup ${version}.${ext}"
    },
    nsis: {
      oneClick: false,
      perMachine: false,
      allowToChangeInstallationDirectory: true,
      createDesktopShortcut: true,
      createStartMenuShortcut: true,
      differentialPackage: false
    }
  },
  'electron-builder "build" config'
);

if (changed) {
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");
  console.log("  -> package.json saved");
} else {
  ok("package.json already has the Electron setup");
}
console.log(`  version in package.json: ${pkg.version}  (change it there if you want a new installer number)`);

/* ------------------------------------------------------------- server.ts */

console.log("\n== server.ts ==");
if (!fs.existsSync(serverPath)) {
  bad("server.ts not found.");
} else {
  let src = fs.readFileSync(serverPath, "utf8");
  const before = src;

  // a) vite must be imported dynamically (only in development)
  const staticImport = /^import\s*\{\s*createServer\s+as\s+createViteServer\s*\}\s*from\s*["']vite["'];?\s*\r?\n/m;
  if (staticImport.test(src)) {
    src = src.replace(staticImport, "");
    fix('removed static import of "vite"');
  }
  if (/createViteServer/.test(src) && !/await import\(["']vite["']\)/.test(src)) {
    src = src.replace(
      /(\n[ \t]*)const vite = await createViteServer\(/,
      '$1const { createServer: createViteServer } = await import("vite");$1const vite = await createViteServer('
    );
    fix('vite is now loaded dynamically (development only)');
  }

  // b) static folder can be overridden by Electron
  if (!/process\.env\.STATIC_DIR/.test(src)) {
    const re = /const distPath = path\.join\(process\.cwd\(\), ["']dist["']\);/;
    if (re.test(src)) {
      src = src.replace(re, 'const distPath = process.env.STATIC_DIR || path.join(process.cwd(), "dist");');
      fix("STATIC_DIR support added");
    } else {
      bad('could not find "const distPath = path.join(process.cwd(), \'dist\')" in server.ts');
    }
  }

  // c) listen address (Electron binds to 127.0.0.1 only)
  if (!/process\.env\.HOST/.test(src)) {
    const re = /app\.listen\(\s*PORT\s*,\s*["']0\.0\.0\.0["']\s*,\s*\(\)\s*=>\s*\{/;
    if (re.test(src)) {
      src = src.replace(re, 'const HOST = process.env.HOST || "0.0.0.0";\n  app.listen(PORT, HOST, () => {');
      fix("HOST support added");
    } else {
      bad('could not find app.listen(PORT, "0.0.0.0", ...) in server.ts');
    }
  }

  // d) port + data folder should come from the environment too (Electron sets them)
  if (!/process\.env\.PORT/.test(src)) {
    const re = /const PORT\s*=\s*3000;/;
    if (re.test(src)) {
      src = src.replace(re, "const PORT = Number(process.env.PORT) || 3000;");
      fix("PORT read from environment");
    }
  }

  // e) database files must live in the user's data folder (AppData), not in the install folder
  const dbRe = /path\.join\(process\.cwd\(\),\s*(["'])(db_[a-z_]+\.json)\1\)/g;
  if (dbRe.test(src)) {
    src = src.replace(dbRe, 'path.join(process.env.DATA_DIR || process.cwd(), "$2")');
    fix("db_*.json files now use DATA_DIR (AppData)");
  }

  if (src !== before) {
    fs.writeFileSync(serverPath, src, "utf8");
    console.log("  -> server.ts saved");
  } else {
    ok("server.ts already compatible with Electron");
  }
}

/* ---------------------------------------------------------- needed files */

console.log("\n== required files ==");
const mainFile = path.join(root, "electron", "main.cjs");
if (fs.existsSync(mainFile)) ok("electron/main.cjs found");
else bad("electron/main.cjs is MISSING (create the folder 'electron' and put main.cjs inside)");

if (fs.existsSync(path.join(root, "build", "icon.ico"))) ok("build/icon.ico found");
else console.log("  [WARN] build/icon.ico not found: the default Electron icon will be used");

console.log(
  problems === 0
    ? "\nAll good. Next:  npm install   then   npm run electron:build\n"
    : `\n${problems} problem(s) found. Fix them, then run this script again.\n`
);
process.exit(problems === 0 ? 0 : 1);
