import express from "express";
import { createServer } from "http";
import { fileURLToPath } from "url";
import config from "./config.js";
import fsRouter from "./routes/fs.js";
import sharesRouter from "./routes/shares.js";
import authRouter from "./routes/auth.js";
import downloadRouter from "./routes/download.js";
import settingsRouter from "./routes/settings.js";
import requireAuth from "./middleware/requireAuth.js";
import type { ErrorRequestHandler } from "express";

const app = express();

// Trust X-Forwarded-For from private/docker proxies (e.g. Nginx Proxy Manager)
// so download logs record the real client IP. RFC1918 ranges only.
app.set("trust proxy", "loopback, linklocal, uniquelocal, 172.16.0.0/12");

// ── Middleware ────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()}  ${req.method}  ${req.path}`);
  next();
});

// ── Routes ────────────────────────────────────────────────
app.get("/health", (_req, res) =>
  res.json({
    status: "ok",
    version: process.env.npm_package_version || "1.0.0",
  }),
);

app.use("/api/auth", authRouter);
app.use("/api/fs", requireAuth, fsRouter);
app.use("/api/shares", requireAuth, sharesRouter);
app.use("/s", downloadRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/admin", settingsRouter);

// ── 404 ───────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: "Not found." }));

// ── Global error handler ──────────────────────────────────
const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error("[unhandled]", err);

  res.status((err as any).status || 500).json({
    error: err instanceof Error ? err.message : "Internal server error.",
  });
};

app.use(errorHandler);

// ── Start — only when run directly, not when imported by tests ──────────
// ESM equivalent of `if (require.main === module)`
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = createServer(app);

  // Downloads can stream for a long time — disable the default 5-minute
  // request timeout that would otherwise kill large/slow transfers.
  server.requestTimeout = 0;
  server.headersTimeout = 60_000;
  server.keepAliveTimeout = 65_000;

  server.listen(config.port, () => {
    console.log(`SelfDrop backend listening on port ${config.port}`);
    console.log(`FILES_ROOT: ${config.filesRoot}`);
    console.log(`DB_PATH:    ${config.dbPath}`);
  });
}

export default app;
