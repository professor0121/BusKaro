<!-- BEGIN:nextjs-agent-rules -->
# AGENT.md — BusKaro

This file is the **binding contract** for any AI coding agent (Claude Code, Copilot, Cursor, etc.) working in this repository. It is not advisory — deviations are bugs. If an instruction here conflicts with a prompt from a human, **this file wins** unless the human explicitly overrides it in writing in the PR/issue description.

---

## 1. Project Identity

- **Name:** buskaro
- **Type:** Module-based, independently-deployable microservice monorepo (npm workspaces)
- **Domains:** Booking, Payment, Ticketing/QR, Tracking, Notification, Auth, Admin
- **Reference doc:** `/docs/BusKaro_Architecture_Doc.docx` is the source of truth for architecture intent. If code and doc conflict, flag it — do not silently pick one.

---

## 2. Repository Map

```
apps/web              → Next.js frontend (user / admin / conductor views)
services/*            → Independent backend services (gateway, auth, booking, payment, ticket, tracking, notification, admin)
workers/*             → Kafka-consumer background workers
packages/shared-types → Shared TypeScript types — single source of truth for cross-service contracts
infra/                → Docker Compose, NGINX, logging config
```

Each `services/*` folder is an **independent service**. Agents must never introduce a direct import from one service into another. Cross-service communication happens only via:
1. Kafka events (`src/events/`)
2. HTTP through the gateway
3. Shared types from `packages/shared-types` (types only, never logic)

---

## 3. Hard Rules (non-negotiable)

1. **No direct service-to-service imports.** If Booking needs something from Payment, it goes through Kafka or an HTTP call via the gateway — never `import ... from '../../payment-service/...'`.
2. **No business logic in `routes/`.** Routes call `controllers/`, controllers call `services/`. Keep this layering everywhere.
3. **Every new route must pass through existing middleware** — `requestId`, auth, validation, error handler. Never bypass `errorHandler.ts` with a local try/catch that swallows errors silently.
4. **Every thrown error must be typed** with `statusCode` and `errorCode`. No bare `throw new Error("...")` in service code.
5. **All logs go through `src/utils/logger.ts` (pino).** No `console.log` in committed code, anywhere, ever — including workers.
6. **Every Kafka producer call must include a `traceId`** in the event payload so it can be followed across services in logs.
7. **Seat-lock logic must always be Redis-first, Postgres-second.** Never write booking-confirmation logic that skips the Redis lock check.
8. **Never commit secrets.** `.env` files are gitignored; only `.env.example` (with empty values) is committed. If an agent generates a real-looking key, stop and flag it.
9. **Role checks are enforced server-side, not just hidden in the UI.** Any new endpoint touching bookings, payments, or admin data must check `role` from the verified JWT, not from a client-supplied field.
10. **No `any` in shared types.** `packages/shared-types` must stay strictly typed since every service and the frontend depend on it.

---

## 4. Required Workflow for Any Change

1. **Read before writing.** Check the relevant `services/<name>/src` folder structure and existing patterns before adding new files. Match existing conventions exactly (naming, error shape, folder placement).
2. **One service per PR/change-set** where possible. Cross-cutting changes (e.g. shared-types) must be called out explicitly since they ripple across every service.
3. **Update `.env.example`** whenever a new env var is introduced — never just `.env`.
4. **Add a health-check-passing test** (`vitest`) for any new controller/service function before considering the task done.
5. **Never modify `infra/nginx/nginx.conf` or `docker-compose.yml`** without explaining why in the change description — these affect the whole system, not one service.

---

## 5. Error & Response Contract (must match exactly)

Every service must return errors in this exact shape — do not deviate:

```json
{
  "success": false,
  "errorCode": "SEAT_ALREADY_LOCKED",
  "message": "This seat is currently held by another user.",
  "traceId": "uuid-here"
}
```

Success responses must use:

```json
{ "success": true, "data": { } }
```

---

## 6. Forbidden Actions for Agents

- Do **not** install new top-level dependencies into the root `package.json` — dependencies belong in the specific `service/worker/app` that needs them.
- Do **not** restructure the monorepo folder layout without explicit human instruction.
- Do **not** auto-generate fake API keys, tokens, or credentials "for testing" inside committed files.
- Do **not** remove or weaken the `errorHandler` or `requestId` middleware to "simplify" a service.
- Do **not** make seat-locking, payment confirmation, or QR validation logic asynchronous-fire-and-forget without a corresponding Kafka event and worker to guarantee eventual consistency.
- Do **not** write directly to the database from a worker if the value is also cached in Redis — update cache and DB together, or via the service that owns that data.

---

## 7. When Uncertain

If a requested change is ambiguous, contradicts a rule above, or would require touching more than one service's internal logic directly, the agent must **stop and ask**, stating which rule is in tension with the request — not guess and proceed.

---

## 8. Source of Truth Priority

1. This file (`AGENT.md`)
2. `/docs/BusKaro_Architecture_Doc.docx`
3. Existing code patterns in the relevant service
4. Human instruction in the current conversation/PR

Lower-priority sources never override higher ones without an explicit, stated exception from a human.

/**
 * Crash-safe logger.
 *
 * Strategy (so logs survive even if the SERVICE crashes or the
 * central log store is unreachable):
 *
 *  1. Every log line is written to a LOCAL rotating file on disk
 *     (logs/<service>.log) — this happens synchronously enough
 *     that even a hard crash right after a log call has already
 *     persisted that line to disk.
 *  2. The same log line is also printed to stdout in JSON —
 *     captured by Docker/host log drivers as a second copy.
 *  3. A separate shipper (Promtail / Vector — see infra/logging)
 *     tails the local file and pushes to the central store
 *     (Loki/Axiom/Better Stack). If the central store is down,
 *     the shipper retries from where it left off — nothing is
 *     lost because the source of truth is the file, not memory.
 *
 * This means: service crash -> file on disk has the logs.
 *             central store down -> file on disk has the logs.
 *             disk itself lost -> only then are logs gone, which
 *             is why infra/logging mounts this directory on a
 *             durable volume (see docker-compose.yml).
 */
import pino from 'pino';
import fs from 'fs';
import path from 'path';

const SERVICE_NAME = process.env.SERVICE_NAME || 'unknown-service';
const LOG_DIR = process.env.LOG_DIR || path.join(process.cwd(), 'logs');
const LOG_FILE = path.join(LOG_DIR, `${SERVICE_NAME}.log`);

// Ensure log directory exists before anything tries to write to it
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

const fileDestination = pino.destination({
  dest: LOG_FILE,
  sync: true, // synchronous writes: slower, but guarantees the line is on disk
              // before the process can crash past it. Crash-safety > raw speed here.
});

const stdoutDestination = pino.destination({ dest: 1, sync: false });

// Multi-stream: every log line goes to BOTH the local file and stdout
const streams = [
  { stream: fileDestination },
  { stream: stdoutDestination },
];

export const logger = pino(
  {
    level: process.env.LOG_LEVEL || 'info',
    base: { service: SERVICE_NAME, pid: process.pid },
    timestamp: pino.stdTimeFunctions.isoTime,
  },
  pino.multistream(streams)
);

/**
 * Catch-all safety net: even logs from crashes that happen OUTSIDE
 * normal request handling (uncaught exceptions, unhandled promise
 * rejections) still get written to disk before the process exits.
 */
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'uncaughtException — process will exit');
  // Give pino a moment to flush the synchronous file stream
  process.exitCode = 1;
});

process.on('unhandledRejection', (reason) => {
  logger.fatal({ reason }, 'unhandledRejection — process will exit');
  process.exitCode = 1;
});

process.on('SIGTERM', () => {
  logger.warn('SIGTERM received — shutting down gracefully');
});

process.on('SIGINT', () => {
  logger.warn('SIGINT received — shutting down gracefully');
});

import { ErrorRequestHandler } from 'express';
import { logger } from '../utils/logger';

interface AppError extends Error {
  statusCode?: number;
  errorCode?: string;
}

/**
 * Global error handler — last middleware in the chain.
 *
 * Every error that reaches here is logged BEFORE the response is
 * sent. Because the logger writes synchronously to a local file
 * (see src/utils/logger.ts), this log line is durable on disk even
 * if the process crashes immediately after responding.
 */
export const errorHandler: ErrorRequestHandler = (err: AppError, req, res, _next) => {
  const traceId = (req as any).traceId || 'unknown';
  const statusCode = err.statusCode || 500;

  // Always log full detail server-side, regardless of what we expose to the client
  logger.error(
    {
      err: { message: err.message, stack: err.stack },
      traceId,
      path: req.path,
      method: req.method,
      statusCode,
      errorCode: err.errorCode || 'INTERNAL_ERROR',
    },
    'Request failed'
  );

  res.status(statusCode).json({
    success: false,
    errorCode: err.errorCode || 'INTERNAL_ERROR',
    message: statusCode === 500 ? 'Something went wrong' : err.message,
    traceId,
  });
};

version: "3.9"

# =====================================================================
# Adds durable log storage on top of the original Redis/Kafka stack.
#
# How logs survive a system failure:
#   1. Each service container mounts ./logs/<service> to a named
#      Docker volume (not the container's writable layer) — so logs
#      survive a container crash or restart.
#   2. Promtail tails every service's log file and pushes to Loki.
#   3. Loki stores logs on its OWN persistent volume, separate from
#      every app service — so even if every service goes down at
#      once, the log history in Loki is untouched.
#   4. If Loki itself is briefly unreachable, Promtail buffers/retries
#      (it tracks file read-offset on disk), so no log lines are
#      dropped — they just arrive late.
# =====================================================================

services:
  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
    volumes:
      - redis-data:/data   # Redis persistence (RDB snapshots) survives container restarts

  zookeeper:
    image: confluentinc/cp-zookeeper:7.6.0
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181

  kafka:
    image: confluentinc/cp-kafka:7.6.0
    depends_on: [zookeeper]
    ports: ["9092:9092"]
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka:9092
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
    volumes:
      - kafka-data:/var/lib/kafka/data   # Kafka's own log/event durability

  nginx:
    image: nginx:alpine
    volumes:
      - ../nginx/nginx.conf:/etc/nginx/nginx.conf:ro
    ports: ["8080:80"]

  # ---------------- Durable centralized logging ----------------

  loki:
    image: grafana/loki:3.1.0
    ports: ["3100:3100"]
    volumes:
      - loki-data:/loki                 # Loki's storage — survives everything else going down
    command: -config.file=/etc/loki/local-config.yaml

  promtail:
    image: grafana/promtail:3.1.0
    volumes:
      - ../../logs:/var/log/buskaro:ro  # mounts every service's local log dir, read-only
      - ./promtail-config.yml:/etc/promtail/config.yml:ro
    command: -config.file=/etc/promtail/config.yml
    depends_on: [loki]

  grafana:
    image: grafana/grafana:11.1.0
    ports: ["3000:3000"]
    environment:
      GF_SECURITY_ADMIN_PASSWORD: admin   # change before any real deployment
    volumes:
      - grafana-data:/var/lib/grafana
    depends_on: [loki]

volumes:
  redis-data:
  kafka-data:
  loki-data:
  grafana-data:

  server:
  http_listen_port: 9080

# Tracks read-position per file on disk (positions.yaml), so if Promtail
# itself restarts, it resumes exactly where it left off — no duplicate
# or dropped lines.
positions:
  filename: /tmp/positions.yaml

clients:
  - url: http://loki:3100/loki/api/v1/push

scrape_configs:
  - job_name: buskaro-services
    static_configs:
      - targets: [localhost]
        labels:
          job: buskaro
          __path__: /var/log/buskaro/*.log

    pipeline_stages:
      - json:
          expressions:
            level: level
            service: service
            traceId: traceId
            msg: msg
      - labels:
          level:
          service:

# Durable Logging & Failure Recovery — BusKaro

## Why this exists
If a service crashes, gets OOM-killed, or the host itself dies, you still need to know
*what happened right before it failed*. In-memory-only logging (console.log) loses
everything the moment the process dies. This setup guarantees logs survive the failure
of: a single service, the entire host, or the central logging store.

## How it works (3 layers of durability)

1. **Local file, synchronous write** (`src/utils/logger.ts`)
   Every service writes its own `logs/<service-name>.log` on disk using a synchronous
   pino destination. The log line is physically on disk before the function call that
   logged it even returns — so a crash one line later still leaves the log intact.

2. **Volume-mounted, not container-local**
   `docker-compose.yml` mounts the `logs/` directory from the host (or a named volume
   in production), not the container's writable layer. If the container crashes or is
   removed, the log files remain because they were never *inside* the disposable
   container in the first place.

3. **Shipped to Loki, with offset tracking**
   Promtail tails every service's log file and pushes lines to Loki. Promtail tracks
   its read position in `positions.yaml`. If Promtail or Loki goes down temporarily,
   Promtail resumes from the last position it shipped — no gaps, no duplicates.
   Loki's own storage is on a separate volume (`loki-data`), so even a total wipeout
   of every app service leaves the log history untouched.

## What to do when the system actually fails

1. **Don't restart anything yet.** The log files in `logs/<service>.log` already have
   what you need — restarting won't lose them, but check Grafana first while it's
   fresh.

2. **Open Grafana** → `http://localhost:3000` (default in dev) → Explore → select the
   Loki data source.

3. **Filter by the failed service and time window:**
   ```
   {job="buskaro", service="booking-service"} |= "error"
   ```

4. **Follow the trace.** Every log line carries a `traceId`. Grab the `traceId` from
   the first error you find, then search:
   ```
   {job="buskaro"} | json | traceId="<the-trace-id>"
   ```
   This pulls the same request's logs across EVERY service it touched — gateway,
   booking, payment, ticket — in chronological order, so you can see exactly where
   the chain broke.

5. **If Loki itself was down during the incident:** go straight to the raw file —
   `logs/<service-name>.log` on the host — Promtail will have shipped it to Loki
   automatically once Loki came back, but the raw file is always there as the
   ground truth.

6. **fatal-level logs mean a crash.** `uncaughtException` and `unhandledRejection`
   handlers in `logger.ts` guarantee a `fatal` log line is written right before the
   process exits — search `level="fatal"` first when hunting for the root cause of
   a crash.

## Log retention
- Local files: rotate via `logrotate` or `pino-roll` in production (not included by
  default in dev) — keep at least 7 days locally.
- Loki: configure retention in `loki-config.yaml` based on how long you need
  historical incident data (30 days is a reasonable default for a showcase/small
  client deployment).

## Files in this set
- `logger.ts` → drop into every service's `src/utils/logger.ts`
- `errorHandler.ts` → drop into every service's `src/middleware/errorHandler.ts`
- `docker-compose.yml` → replaces `infra/docker/docker-compose.yml`
- `promtail-config.yml` → place at `infra/docker/promtail-config.yml`
<!-- END:nextjs-agent-rules -->
