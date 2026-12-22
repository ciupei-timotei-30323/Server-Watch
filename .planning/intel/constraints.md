# Constraints & Technical Specifications

Synthesized from `docs/PRD.md` (precedence `0`, authoritative) and `docs/ARCHITECTURE.md` (precedence `1`, subordinated on conflict). User resolution for R18 (`Cloudflare API` only, no `ApplyTunnel`) is applied throughout.

## Technology Stack & Single-Origin Hosting
- source: docs/ARCHITECTURE.md §1; docs/PRD.md §6
- type: nfr
- content: Backend: ASP.NET Core (.NET 10), one project, one container. Frontend: React, Vite, TypeScript, shadcn/ui built to static files served by the backend (single deployment, single origin, no CORS). Database: PostgreSQL on Neon with EF Core/Npgsql, migrations applied at startup. Agent: .NET Worker Service with Docker.DotNet run by systemd on each server. Transport: outbound SignalR WebSocket opened by the agent (no inbound ports on home router). Auth: cookie sessions with ASP.NET `PasswordHasher`. Email: Brevo transactional HTTP API. Tunnels (R18, deferred): `cloudflared` systemd service on each server managed exclusively via Cloudflare API from the backend.

## Repository Layout
- source: docs/ARCHITECTURE.md §3
- type: nfr
- content: Single root solution layout: `/src/Server` (API, hubs, background services, EF Core; `/Features`: Auth, Users, Containers, Servers, Alerts, Tunnels), `/src/Agent` (Worker service), `/src/Contracts` (shared DTOs and hub interfaces), `/src/web` (React app), `/tests/Server.Tests` (xUnit, Testcontainers PostgreSQL), `/deploy` (Dockerfile, agent.service, install-agent.sh). Do not add unrequested projects or layers.

## Database Schema & Data Protection Keys
- source: docs/ARCHITECTURE.md §4
- type: schema
- content: Tables: `users` (id, username [unique], email, password_hash, role, cpu_cap_millis, ram_cap_mb, is_disabled, security_stamp, cap_enforce_at); `servers` (id, name, agent_key_hash, total_cpu_millis, total_ram_mb, last_seen_at, boot_id, state [`Active`, `ShuttingDown`, `ShutDown`], outage_alerted, tunnel_id); `containers` (id, owner_id, server_id, image, cpu_millis, ram_mb, state, started_at, resume_after_boot, last_logs, subdomain [unique], exposed_port, is_exposed); `container_env` (container_id, key, encrypted_value); `container_ports` (container_id, container_port, host_port); `email_outbox` (id, to, subject, body, attempts, sent_at); `data_protection_keys` (managed by ASP.NET). CPU stored as integer millicores (`0.5 vCPU = 500`). Env values encrypted with ASP.NET Data Protection; keys MUST be persisted in Postgres so redeploys do not invalidate saved values/sessions (note: key ring is not separately encrypted, so DB access implies access to secrets).

## Container State Model & First-Deploy Contract
- source: docs/PRD.md R7, R17; docs/ARCHITECTURE.md §5
- type: schema
- content: Stored states: `Pending`, `Running`, `Stopped`, `Crashed`, `CapExceeded` (compatible SPEC DB enum; rendered in UI as `Cap Exceeded` per PRD R17). `Offline` is derived from server reachability and rendered as a badge over the stored state. Transitions: deploy accepted -> `Pending`; agent reports start -> `Running`; user stop / disable / host reboot -> `Stopped`; unrequested exit while host online -> `Crashed`; R13 enforcement -> `CapExceeded`; start passing checks from `Stopped`/`Crashed`/`CapExceeded` -> `Pending`. PRD R7 precedence: invalid or private images return an error without leaving a container record persisted (any transitory internal `Pending` state must not remain after pull/start failure).

## Admission Math, Deterministic Placement & Concurrency
- source: docs/PRD.md R5, R8, R11, R12, §6, §9; docs/ARCHITECTURE.md §6
- type: nfr
- content: Authoritative PRD math (PRD wins over SPEC `Pending` inclusion): `userFree = user cap - sum(limits of running containers for user)`; `serverFree = server total - (500m, 1024 MB OS reserve) - sum(limits of running containers on server)`. Deploy checks `userFree`, filters online servers fitting both requested `vCPU` and `RAM`, picks the server with most free allocatable RAM (deterministic tie-break: lowest server id per SPEC §6). Deployed containers stay pinned. Admission check scope per PRD R12 explicitly covers `deploy` and `start` (stopped containers do not count). Subordinated SPEC notes: `pg_advisory_xact_lock` inside a single DB transaction prevents parallel double-booking without contradicting PRD; extending `AdmissionService` checks to `restart`, `redeploy`, and R5 auto-resume (excluding the container being changed) is compatible implementation coverage (R5 already skips auto-restart that would exceed cap).

## Agent SignalR Protocol
- source: docs/PRD.md R14, R15, R16, §6, §7; docs/ARCHITECTURE.md §7; user R18 resolution
- type: protocol
- content: Agent connects outbound via WSS to `/hubs/agent` with its per-server API key. Backend-to-agent commands: `Deploy`, `Start`, `Stop`, `Restart`, `Delete`, `GetLogs`, `StartLogStream`, `StopLogStream`, `Shutdown` (`ApplyTunnel` is explicitly excluded per user R18 resolution; R18 tunnels are managed exclusively via the Cloudflare API). Agent-to-backend messages: `Hello` (on connect: boot id, host totals, container inventory), `Heartbeat` (every 15 s: live CPU/RAM for host and containers), `ContainerChanged` (Docker event: state, exit code, host ports, last 500 log lines on exit), `LogLines` (batched lines while streaming). Commands use SignalR client results with a timeout; image pulls run in background and report via `ContainerChanged`. Commands are idempotent; Docker containers named `mrn-{containerId}`. No offline queue: disconnected agent returns HTTP `409`. Subordinated SPEC note on R15: `Hello` comparing `boot_id` (same `boot_id` -> `Crashed`, new `boot_id` -> `Stopped` without crash email) and sending crash email on transition into `Crashed` are protocol replay/reboot-distinction mechanics only; they must NOT add cooldown or deduplication logic against PRD R15 (unexpected exit while host remains online leaves container stopped and sends one email).

## Docker Runtime & Container Security Constraints
- source: docs/PRD.md R7, R10, §6, §7; docs/ARCHITECTURE.md §7
- type: nfr
- content: Public `ghcr.io` and public Docker Hub images only (anonymous pull). Docker settings: `NanoCpus` from CPU limit; `Memory` and `MemorySwap` both equal to RAM limit; restart policy `no` (never auto-restart crashed containers); empty host port so Docker assigns a free host port (agent re-reports host ports after every start since Docker may reassign them); no privileged mode, host networking, volumes, or mounts; log rotation `max-size=10m`, `max-file=3`. Env var values are masked in the UI and never written to platform or agent logs.

## Operational Flows & Failure Handling
- source: docs/PRD.md R3, R5, R7, R9, R10, R13, R14, R16, R18, §5; docs/ARCHITECTURE.md §8; user R18 resolution
- type: protocol
- content: Deploy: validate public registry -> admit -> pull and start; on failure, return error with no container record left persisted (PRD R7). Redeploy: pull new image first; remove old container and create new only after pull succeeds (old stays on pull failure). Cap reduction (R13): lowering cap below running total sets `cap_enforce_at = now + 5 min` and queues warning email; recompute at deadline, stop newest running container(s) until within cap, send report email (no second email if resolved before deadline). Outage (R14): check `last_seen` every 15 s; 2 min silence on `Active` server sets `outage_alerted` and queues one Admin email + one per affected user ("server unreachable, containers may be stopped"); reconnect clears flag with no recovery email. Shutdown/resume (R5): set `ShuttingDown`, mark running containers `resume_after_boot`, send `Shutdown` (agent stops containers and runs `systemctl poweroff`, no Wake-on-LAN); on reconnect with new `boot_id`, set `Active` and resume oldest-started first, skipping disabled owners and over-cap containers. Disable/Delete (PRD R3/R16 win): Disable updates security stamp, blocks login immediately, and stops running containers; Delete must remove all of the user's containers (and any R18 tunnel routes) before deleting the account; no offline action queueing is allowed (user-initiated commands on offline servers return HTTP `409`). Subordinated SPEC note: stopping a disabled user's or R13-targeted containers on reconnect reconciles desired state rather than queueing user actions. Logs: browser joins `/hubs/logs` for one container; backend checks ownership, streams from agent, stops when last viewer leaves; stopped/crashed containers return `last_logs` with inactive-stream notice. Tunnels (R18, deferred): one remotely managed tunnel per server; backend rebuilds full ingress list (`hostname -> http://localhost:{hostPort}`, then 404 catch-all) and maintains one proxied CNAME per subdomain exclusively via Cloudflare API on start/redeploy/toggle; delete removes both.

## REST API Contract
- source: docs/ARCHITECTURE.md §9; docs/PRD.md R1–R12, R18
- type: api-contract
- content: Endpoints: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/me` (any); `PUT /api/me/email` (any); `GET /api/admin/users`, `POST /api/admin/users`, `PATCH /api/admin/users/{id}`, `DELETE /api/admin/users/{id}` (Admin); `GET /api/admin/servers`, `POST /api/admin/servers/{id}/shutdown` (Admin); `GET /api/containers`, `POST /api/containers`, `GET /api/containers/{id}`, `PUT /api/containers/{id}`, `DELETE /api/containers/{id}` (User; compatible SPEC refinement: updates/redeploy use `PUT /api/containers/{id}`, no separate `/redeploy` route); `POST /api/containers/{id}/start`, `POST /api/containers/{id}/stop`, `POST /api/containers/{id}/restart` (User); `GET /api/containers/{id}/logs`, `PUT /api/containers/{id}/exposure` (User; R18 deferred). UI polls state and stats every 5 s; only logs are pushed over SignalR (`/hubs/logs`).

## Security & Isolation Constraints
- source: docs/PRD.md R1, R2, R3, R6, R7, R10, §6; docs/ARCHITECTURE.md §10
- type: nfr
- content: Cookies are `HttpOnly`, `Secure`, `SameSite=Strict`. Security stamp and disabled flag are checked on every request. Container queries filter by `owner_id`; another user's resource returns HTTP `403` (compatible SPEC refinement for PRD R6 authorization error). Agent keys are random 256-bit values stored hashed on the server. Never log request bodies, command payloads, or env var values; API returns env keys only. Rate limit the login endpoint. Operational risk noted in SPEC: agent runs as root (Docker and poweroff access), so a compromised backend controls both hosts; users can run any public image on the LAN, so invite only trusted users.

## Hosting, Secrets & State Persistence
- source: docs/PRD.md §5, §6; docs/ARCHITECTURE.md §8, §11
- type: nfr
- content: Azure Container Apps backend: `0.25 vCPU`, `0.5 GiB`, `minReplicas = maxReplicas = 1`, Single active revision mode, external HTTPS ingress (scale-to-zero disabled). Secrets: `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_EMAIL`, `DATABASE_URL`, `BREVO_API_KEY`, `AGENT_KEY_1`, `AGENT_KEY_2`; R18-only deferred secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_ZONE_ID`. Agent env (`/etc/morannon-agent.env`): `BACKEND_URL`, `AGENT_KEY`. PRD §5 precedence on persistence: state persists in Postgres across backend replica restarts, and the single replica reconnects to 15-second heartbeats inside the 2-minute R14 timeout. Subordinated SPEC Neon free-tier guidance (100 compute hrs/month, 5-min idle suspend): avoid unnecessary DB writes for every live telemetry tick (keep live stats/heartbeats in memory, load pending `cap_enforce_at` and unsent email outbox at startup, persist `last_seen_at` on connect/disconnect, and allow a 2-minute grace window after backend restart) only where compatible with durable persistence and R14 behavior.

## Budget, Hardware, Timing & Non-Goals
- source: docs/PRD.md §6, §7
- type: nfr
- content: Budget ceiling `$100`. Target/defense date: January 5, 2027. Hardware: 2 physical Ubuntu Server machines (`amd64`, same LAN), each reserving `0.5 vCPU` and `1024 MB` RAM for the host OS. Timing: 15-second heartbeats, 2-minute R14 unreachable timeout, 5-minute R13 cap-reduction grace window. Non-goals (v1): auto-migration/failover, Wake-on-LAN or remote power-on, private registries/auth token storage, privileged mode/host networking/volumes, auto-restart on crash (R15), crash-alert cooldown/deduplication logic, "server back online" recovery emails (R14), self-service password change, Admin-owned containers, offline action queueing (R16), external internet data feed, own-team/cross-team integrations, billing, custom user-chosen domains, manual server selection.

## Testing Strategy
- source: docs/ARCHITECTURE.md §12
- type: nfr
- content: Unit tests: admission, scheduler, R13 selection, resume ordering. Integration tests: authorization/isolation and reconciliation using a fake agent and Testcontainers PostgreSQL. Manual tests on both Ubuntu servers: deploy, crash, unplug network, admin shutdown, power on.
