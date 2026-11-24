import { spawnSync } from "node:child_process";
import { createConnection } from "node:net";
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const clusterDir = path.join(process.env.LOCALAPPDATA || path.join(root, ".postgres"), "MindDock", "pgdata");
const logFile = path.join(path.dirname(clusterDir), "postgres.log");
const windowsBin = "C:\\Program Files\\PostgreSQL\\18\\bin";

function loadDatabaseUrl() {
  const envPath = path.join(root, ".env");
  if (!existsSync(envPath)) {
    throw new Error("Missing .env. Copy .env.example and set DATABASE_URL before starting MindDock.");
  }

  const match = readFileSync(envPath, "utf8").match(/^\s*DATABASE_URL\s*=\s*"?([^"\r\n]+)"?/m);
  if (!match) throw new Error("DATABASE_URL is not set in .env.");
  return new URL(match[1].replace(/^postgresql:/, "http:"));
}

function isLocalHost(hostname) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

function waitForPort(port, timeoutMs = 15000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = createConnection({ host: "127.0.0.1", port });
      socket.once("connect", () => {
        socket.end();
        resolve();
      });
      socket.once("error", () => {
        socket.destroy();
        if (Date.now() - started > timeoutMs) {
          reject(new Error(`PostgreSQL did not start on port ${port}.`));
          return;
        }
        setTimeout(attempt, 250);
      });
    };
    attempt();
  });
}

function binPath(name) {
  const local = path.join(windowsBin, `${name}.exe`);
  if (existsSync(local)) return local;
  return name;
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    ...options,
  });
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || "").trim();
    throw new Error(`${command} ${args.join(" ")} failed${detail ? `: ${detail}` : ""}`);
  }
  return result.stdout.trim();
}

const databaseUrl = loadDatabaseUrl();
if (!isLocalHost(databaseUrl.hostname)) {
  process.exit(0);
}

const port = Number(databaseUrl.port || 5432);
const user = decodeURIComponent(databaseUrl.username);
const password = decodeURIComponent(databaseUrl.password);
const database = decodeURIComponent(databaseUrl.pathname.replace(/^\//, "")).split("?")[0];
const env = { ...process.env, PGPASSWORD: password, PGUSER: user, PGHOST: "127.0.0.1", PGPORT: String(port) };

try {
  await waitForPort(port, 750);
} catch {
  mkdirSync(path.dirname(clusterDir), { recursive: true });
  if (!existsSync(path.join(clusterDir, "PG_VERSION"))) {
    const pwFile = path.join(process.env.TEMP || root, "minddock-pg-pw.txt");
    writeFileSync(pwFile, password, { encoding: "ascii" });
    try {
      run(binPath("initdb"), ["-D", clusterDir, "-U", user, "-A", "scram-sha-256", `--pwfile=${pwFile}`, "-E", "UTF8", "--no-locale"]);
    } finally {
      unlinkSync(pwFile);
    }
  }
  run(binPath("pg_ctl"), ["-D", clusterDir, "-l", logFile, "start"]);
  await waitForPort(port);
}

const exists = run(binPath("psql"), ["-d", "postgres", "-tAc", `SELECT 1 FROM pg_database WHERE datname='${database.replace(/'/g, "''")}'`], { env });
if (exists !== "1") {
  run(binPath("createdb"), [database], { env });
}

console.log(`Local PostgreSQL is ready at 127.0.0.1:${port}/${database}.`);
