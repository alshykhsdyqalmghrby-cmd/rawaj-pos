/**
 * Rawaj on Cloudflare.
 *
 * - The screens (dist/) are served by Cloudflare's static assets, free and from every city.
 * - Every /api call goes to ONE Durable Object ("main"). It runs the same Express server as
 *   Render / the Windows app (server.ts), and keeps every JSON document in its own SQLite
 *   storage, which survives restarts and deploys. One object = one writer, so two devices
 *   syncing at once can never overwrite each other's file.
 */
import { DurableObject } from "cloudflare:workers";
import { handleAsNodeRequest } from "cloudflare:node";
import http from "node:http";

interface Env {
  RAWAJ: DurableObjectNamespace<RawajServer>;
  ASSETS: Fetcher;
}

const PORT = 8080;
// Arabic text is up to 3 bytes a character and a row may hold 8 MB, so stay well below.
const CHUNK = 1_500_000;

// The code module can outlive one Durable Object instance (Cloudflare restarts idle objects in the
// same isolate), so the Express server is made once per isolate and always talks to the storage
// of the instance that is running now.
let activeSql: SqlStorage | null = null;
let activeStorage: DurableObjectStorage | null = null;
let serverReady: Promise<void> | null = null;

const docStore = {
  get(key: string): string | null {
    const rows = activeSql!.exec<{ data: string }>("SELECT data FROM docs WHERE key = ? ORDER BY idx", key).toArray();
    return rows.length ? rows.map((r) => r.data).join("") : null;
  },
  set(key: string, value: string) {
    activeStorage!.transactionSync(() => {
      activeSql!.exec("DELETE FROM docs WHERE key = ?", key);
      for (let i = 0, n = 0; i < value.length || n === 0; i += CHUNK, n++) {
        activeSql!.exec("INSERT INTO docs (key, idx, data) VALUES (?, ?, ?)", key, n, value.slice(i, i + CHUNK));
      }
    });
  },
  backup(key: string, raw: string) {
    activeSql!.exec("INSERT INTO docs (key, idx, data) VALUES (?, 0, ?)", `${key}.corrupt-${Date.now()}`, raw.slice(0, CHUNK));
  }
};

function startServer(): Promise<void> {
  return (serverReady ||= (async () => {
    // server.ts reads process.env while it loads, so import it only now (the env is filled by then)
    (globalThis as any).__RAWAJ_NO_AUTOSTART__ = true;
    const mod = await import("../server");
    mod.setDocStore(docStore);
    const app = await mod.buildApp();
    await new Promise<void>((resolve) => http.createServer(app).listen(PORT, resolve));
  })().catch((err) => { serverReady = null; throw err; }));
}

export class RawajServer extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS docs (key TEXT NOT NULL, idx INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (key, idx))");
    activeSql = ctx.storage.sql;
    activeStorage = ctx.storage;
  }

  async fetch(request: Request): Promise<Response> {
    activeSql = this.ctx.storage.sql;
    activeStorage = this.ctx.storage;
    await startServer();
    // Read the whole body first: Express may answer (401, 429...) before reading it, and the
    // Workers runtime refuses a late read of a request stream once the answer has gone out.
    const body = request.method === "GET" || request.method === "HEAD" ? null : await request.arrayBuffer();
    return handleAsNodeRequest(PORT, new Request(request.url, { method: request.method, headers: request.headers, body }));
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      return env.RAWAJ.get(env.RAWAJ.idFromName("main")).fetch(request);
    }
    return env.ASSETS.fetch(request);
  }
} satisfies ExportedHandler<Env>;
