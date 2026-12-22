---
last_mapped_commit: 89bb8e61bd39e29e816a84018e760feae9c361ed
last_mapped_at: 2026-12-22
---
# External Integrations

**Analysis Date:** 2026-12-22

> **Current repo state:** No external integrations are wired into executable code yet (`src/Server/Program.cs` serves static files only; `src/Agent/Worker.cs` runs a placeholder log loop; `src/Contracts/` is empty). All services below reflect the **locked architecture** documented in `docs/PRD.md`, `docs/ARCHITECTURE.md`, and `AGENTS.md`, alongside the CI/container tooling that **is** currently active in `.github/workflows/ci.yml` and `deploy/Dockerfile`.

## APIs & External Services

**Transactional Email (planned — R13, R14, R15):**
- Brevo transactional HTTP API - Sends cap-reduction warning/stop-report emails (R13), server-unreachable outage alerts (R14 — no recovery email), and container crash alerts (R15)
  - SDK/Client: Not yet installed (HTTP API planned; queued via `email_outbox` table in PostgreSQL)
  - Auth: `BREVO_API_KEY` environment secret

**Container Runtime & Registries (planned — R4, R7, R9, R10):**
- Local Docker Engine (on each of the 2 Ubuntu home servers) - Image pulls, container lifecycle (`mrn-{containerId}`), CPU/RAM limits (`NanoCpus`, `Memory`, `MemorySwap`), restart policy `no`, random host port assignment, log rotation (`max-size=10m`, `max-file=3`), live stats, exit events, and log streaming
  - SDK/Client: `Docker.DotNet` (planned in `src/Agent/Agent.csproj`, not yet installed)
  - Auth: Local Docker socket (agent runs as `root` under `systemd` for Docker and `systemctl poweroff` access)
- Public `ghcr.io` & Docker Hub - Anonymous image pulls for Standard User deployments (private registries and auth tokens are explicitly out of scope per `docs/PRD.md`)
  - SDK/Client: Pulled via local Docker daemon
  - Auth: None (anonymous public pulls only)

**Cloudflare Tunnel & DNS (deferred — R18, build last):**
- Cloudflare API + `cloudflared` systemd service - Optional per-container public HTTP exposure at `https://<random-string>.morannon.systems` using one remotely managed tunnel per Ubuntu server and proxied CNAME records
  - SDK/Client: Not yet implemented; deferred until R1–R17 are complete and requested (`AGENTS.md`, `docs/PRD.md`)
  - Auth: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_ZONE_ID`

**Host OS Power Management (planned — R5):**
- `systemd` (`systemctl poweroff`) - Admin-initiated shutdown of either Ubuntu host; no Wake-on-LAN or remote power-on
  - SDK/Client: Local process invocation from `src/Agent`
  - Auth: Agent runs as `root`

## Data Storage

**Databases:**
- PostgreSQL on Neon *(planned — not yet configured in `src/Server/Server.csproj`)*
  - Connection: `DATABASE_URL` environment secret
  - Client: EF Core with Npgsql; migrations applied automatically at server startup
  - Planned tables (`docs/ARCHITECTURE.md`): `users`, `servers`, `containers`, `container_env`, `container_ports`, `email_outbox`, `data_protection_keys`
  - Operational constraint: Neon free tier offers 100 compute hours/month and suspends after 5 idle minutes. Live heartbeats, stats, and R13/R14 timers stay **in memory**; database queries occur only on state changes, startup recovery, and agent connect/disconnect.

**File Storage:**
- Local filesystem only - Compiled React SPA assets served from `src/Server/wwwroot` (`src/Server/Program.cs`, `src/web/vite.config.ts`). No blob/object storage service.

**Caching:**
- In-memory state (planned) - `last_seen` timestamps, live CPU/RAM metrics, pending outage/cap timers inside the single `Server` replica (`min` = `max` = `1`). No Redis or distributed cache.

## Authentication & Identity

**Auth Provider:**
- Custom cookie-based sessions *(planned — not yet implemented in `src/Server/`)*
  - Implementation: ASP.NET Core cookie authentication (`HttpOnly`, `Secure`, `SameSite=Strict`) with ASP.NET `PasswordHasher`
  - Validation: `security_stamp` and `is_disabled` checked on every request to immediately revoke disabled/deleted sessions
  - Admin bootstrap (R1): Seeded on startup if no Admin exists in PostgreSQL using `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_EMAIL`
  - Roles: `Admin` (server/user management, cannot deploy containers) and Standard User (strictly isolated by `owner_id`)
  - Rate limiting: Planned on login endpoint (`POST /api/auth/login`)
- Agent Authentication *(planned)*:
  - Per-server random 256-bit API keys (`AGENT_KEY_1`, `AGENT_KEY_2`), stored hashed (`agent_key_hash`) in `servers` table; agent reads `AGENT_KEY` from `/etc/morannon-agent.env`
- Secret Encryption *(planned)*:
  - Container environment variable values encrypted with ASP.NET Data Protection (`container_env.encrypted_value`); key ring **must** be persisted in PostgreSQL (`data_protection_keys`) so redeploys do not invalidate values or sessions (key ring itself is unencrypted in DB per `docs/ARCHITECTURE.md`).
  - API and UI must never return or log env var values (R7, R10).

## Monitoring & Observability

**Error Tracking:**
- None (not detected; no Sentry/Application Insights/OpenTelemetry packages in `.csproj` or `package.json`)

**Logs:**
- Current: Default ASP.NET Core / `Microsoft.Extensions.Logging` console logging configured in `src/Server/appsettings.json` and `src/Agent/appsettings.json`
- Planned: Structured logging with strict exclusion of request bodies, command payloads, and environment variable values (`docs/ARCHITECTURE.md`, `AGENTS.md`). Container logs are streamed on demand via SignalR (`/hubs/logs`) or served from `containers.last_logs` (last 500 lines on exit).

## CI/CD & Deployment

**Hosting:**
- Azure Container Apps *(planned — not yet deployed)*
  - Config requirements: Single replica (`min` = `max` = `1`), Single active revision mode, `0.25 vCPU`, `0.5 GiB` RAM, external HTTPS ingress, runtime secrets stored on the app (`AGENTS.md`, `docs/ARCHITECTURE.md`).
- Container Registry / Image Build: `deploy/Dockerfile` builds a self-contained ASP.NET Core image bundling the Vite SPA into `src/Server/wwwroot`. CI builds the image with `push: false` (no registry push configured yet).

**CI Pipeline:**
- GitHub Actions (`.github/workflows/ci.yml`)
  - Triggers: `push` to `main`, `pull_request`
  - Permissions: `contents: read`
  - Steps (job `verify` on `ubuntu-latest`):
    1. `actions/checkout@v7`
    2. `actions/setup-node@v7` (`node-version: 26`, npm cache from `src/web/package-lock.json`)
    3. `npm ci`, `npx tsc --noEmit`, `npm run build` in `src/web`
    4. `actions/setup-dotnet@v6` (`dotnet-version: 10.0.x`)
    5. `dotnet restore`, `dotnet build --no-restore`, `dotnet test --no-build`
    6. `docker/setup-buildx-action@v4`, `docker/build-push-action@v7` (`file: deploy/Dockerfile`, `push: false`)
  - Note: `npm run lint` (`oxlint`) is defined in `src/web/package.json` but is **not** currently run in `.github/workflows/ci.yml`.

## Environment Configuration

**Required env vars (planned — not yet read in code):**
- Backend (`Server` / Azure Container Apps secrets):
  - `ADMIN_USERNAME`
  - `ADMIN_PASSWORD`
  - `ADMIN_EMAIL`
  - `DATABASE_URL`
  - `BREVO_API_KEY`
  - `AGENT_KEY_1`
  - `AGENT_KEY_2`
- Backend deferred (R18 only):
  - `CLOUDFLARE_API_TOKEN`
  - `CLOUDFLARE_ACCOUNT_ID`
  - `CLOUDFLARE_ZONE_ID`
- Agent (`/etc/morannon-agent.env` on each Ubuntu server):
  - `BACKEND_URL`
  - `AGENT_KEY`

**Secrets location:**
- Local template: `.env.example` exists in repo root (contents not read; `.env` and `.env.*` are gitignored and dockerignored).
- Production backend: Azure Container Apps runtime secrets (`AGENTS.md`).
- Production agents: `/etc/morannon-agent.env` on each Ubuntu host (`docs/ARCHITECTURE.md`).

## Webhooks & Callbacks

**Incoming:**
- None (no external HTTP webhooks; agent connectivity uses outbound WebSockets so no inbound router ports are opened on the home LAN)
- Planned real-time WebSocket hubs (same-origin on `Server`):
  - `/hubs/agent` - Persistent outbound SignalR WebSocket from each `src/Agent` (`Hello`, `Heartbeat` every 15 s, `ContainerChanged`, `LogLines`; server-to-agent commands `Deploy`, `Start`, `Stop`, `Restart`, `Delete`, `GetLogs`, `StartLogStream`, `StopLogStream`, `ApplyTunnel`, `Shutdown`)
  - `/hubs/logs` - Browser-to-server SignalR WebSocket for live container log streaming

**Outgoing:**
- Brevo transactional email HTTP API *(planned — R13, R14, R15)*
- Cloudflare API for tunnel ingress & DNS CNAME management *(deferred — R18)*
- Browser UI polling: REST endpoints polled every 5 s for state and stats (`docs/ARCHITECTURE.md`); no outgoing user webhooks

---

*Integration audit: 2026-12-22*
