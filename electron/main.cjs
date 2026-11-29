// Electron main process for BARQ POS (برق كاشير) desktop build.
//
// This does NOT re-implement the server: it starts the existing bundled
// Express server (dist/server.cjs, produced by `npm run build`) as a
// separate Node process, waits until it is actually listening, then opens
// a normal desktop window pointing at it. When the window is closed, the
// server process is stopped too.

const { app, BrowserWindow, Menu, shell, dialog } = require("electron");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");

// Fix the app's internal name BEFORE anything reads app.getPath("userData"):
// Electron derives that path from app.name, which otherwise falls back to
// package.json's "name" field ("rawaj-pos") rather than the Arabic display
// name — an ASCII name here keeps the data folder's path stable and simple
// to type/find (Win+R -> %APPDATA% -> RawajPOS) regardless of how the
// installer's display/product name changes later.
app.setName("RawajPOS");

const PORT = 3000;
// With asar packaging on, the packaged app's code lives inside the single
// "app.asar" archive, not a plain "app" folder - Electron's patched fs/module
// loaders read straight through that archive transparently (for `require()`,
// `fork()`, and spawning this same Electron binary with ELECTRON_RUN_AS_NODE),
// so this path is used for requiring/reading files, never as an OS working
// directory (see CWD_DIR below, which must be a real on-disk folder).
const APP_ROOT = app.isPackaged ? path.join(process.resourcesPath, "app.asar") : path.join(__dirname, "..");
// A real, physically-existing folder to use as the spawned server's cwd - the
// asar archive is not a real directory as far as the OS is concerned, so it
// can never be used as a process's working directory, only read from.
const CWD_DIR = app.isPackaged ? process.resourcesPath : APP_ROOT;
const SERVER_ENTRY = path.join(APP_ROOT, "dist", "server.cjs");
// Each customer's own store data lives in their private, writable per-user
// folder (%APPDATA%\RawajPOS on Windows), never inside the installed program
// folder (which may be read-only and must never ship with any pre-existing
// accounts/licenses baked in).
const DATA_DIR = app.getPath("userData");

let serverProcess = null;
let mainWindow = null;

function waitForServer(url, timeoutMs) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const req = http.get(url, (res) => {
        res.destroy();
        resolve(true);
      });
      req.on("error", () => {
        if (Date.now() - start > timeoutMs) reject(new Error("timeout waiting for local server"));
        else setTimeout(tryOnce, 250);
      });
    };
    tryOnce();
  });
}

function startServer() {
  serverProcess = spawn(process.execPath, [SERVER_ENTRY], {
    cwd: CWD_DIR,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      PORT: String(PORT),
      DATA_DIR,
      APP_ROOT,
      NODE_ENV: "production"
    },
    stdio: ["ignore", "pipe", "pipe"]
  });

  serverProcess.stdout.on("data", (d) => console.log(`[server] ${d}`.trimEnd()));
  serverProcess.stderr.on("data", (d) => console.error(`[server] ${d}`.trimEnd()));
  serverProcess.on("exit", (code) => {
    console.log(`[server] exited with code ${code}`);
    serverProcess = null;
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1000,
    minHeight: 650,
    title: "رواج",
    icon: path.join(APP_ROOT, "branding", "rawajpos-icon.ico"),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  Menu.setApplicationMenu(null);

  // Any attempt to open a new window/tab (target="_blank" links, window.open)
  // opens in the user's normal default browser instead of a new app window.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  // Basic deterrent against casually opening DevTools to read the app's
  // bundled source/network traffic: block the DevTools shortcuts, any
  // programmatic openDevTools() call, and the right-click context menu in a
  // packaged build. None of this makes the app's JS unreadable to someone
  // determined to unpack the installed files (no local app can prevent
  // that), it only removes the easy, casual path to it.
  if (app.isPackaged) {
    mainWindow.webContents.on("before-input-event", (event, input) => {
      const key = (input.key || "").toLowerCase();
      const isDevToolsShortcut = key === "f12" || (input.control && input.shift && (key === "i" || key === "j" || key === "c"));
      if (isDevToolsShortcut) event.preventDefault();
    });
    mainWindow.webContents.on("devtools-opened", () => mainWindow.webContents.closeDevTools());
    mainWindow.webContents.on("context-menu", (event) => event.preventDefault());
  }

  mainWindow.loadURL(`http://localhost:${PORT}`);
  mainWindow.on("closed", () => { mainWindow = null; });
}

app.whenReady().then(async () => {
  startServer();
  try {
    await waitForServer(`http://localhost:${PORT}`, 15000);
    createWindow();
  } catch (err) {
    dialog.showErrorBox(
      "تعذر تشغيل رواج",
      "تعذر تشغيل خدمة البرنامج الداخلية. أعد تشغيل البرنامج، وإذا استمرت المشكلة تواصل مع الدعم."
    );
    app.quit();
  }
});

app.on("window-all-closed", () => {
  app.quit();
});

app.on("before-quit", () => {
  if (serverProcess) {
    try { serverProcess.kill(); } catch (e) { /* ignore */ }
    serverProcess = null;
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0 && serverProcess) createWindow();
});
