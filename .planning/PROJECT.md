# Server Watch (Home Server Container Management Dashboard)

## What This Is

Server Watch is a solo-built web dashboard and lightweight host-agent system for managing Docker containers across two physical Ubuntu home servers (`amd64`, same LAN). It gives the server owner (Admin) account management, per-user compute caps, server-level resource monitoring, outage alerts, and safe server shutdown/recovery, while letting trusted Standard Users deploy and operate isolated public-image containers within hard `vCPU` and `MB` RAM limits—all from a single web UI with zero CLI steps.

Built for the *Rețele de Calculatoare / Computer Networks (2026–2027)* course (targeting applicable software rubric items 1–5, 7–9) and real home-network use, with a target/defense date of **January 5, 2027** and a **$100** budget ceiling.

## Core Value

Trusted users can deploy and manage strictly constrained, isolated containers across two home Ubuntu servers from a single web dashboard—with deterministic auto-placement, hard compute caps, reliable failure alerts, and zero manual CLI work.

## Requirements

### Validated

<!-- Shipped and confirmed valuable. Existing repo contains only the build/deploy skeleton. -->

- ✓ Single-solution build skeleton (`ServerWatch.slnx`: `Server`, `Agent`, `Contracts`, `Server.Tests`), React/Vite/TypeScript/shadcn/ui frontend emitting to `src/Server/wwwroot/`, multi-stage `deploy/Dockerfile`, and CI workflow — existing repo (`89bb8e6`)

### Active

<!-- Current v1.0 scope (`docs/PRD.md` [Must] requirements R1–R17). -->

- [ ] **R1**: Authentication, role-scoped cookie sessions, and startup Admin seeding from secrets
- [ ] **R2**: Navigation menu (Settings, Admin-only Account Administration, Log Off) and email-only Settings editing
- [ ] **R3**: Admin account creation, compute cap updates, disabling, and deletion (Admin cannot deploy containers)
- [ ] **R4**: Admin CPU/RAM monitoring for both Ubuntu servers broken down by user and container (accounting for OS reserve)
- [ ] **R5**: Admin-initiated server shutdown (no Wake-on-LAN) and selective auto-restart of eligible containers on manual power-on
- [ ] **R6**: Strict Standard User isolation (zero visibility into other users' resources or aggregate server metrics; HTTP `403` on cross-user access)
- [ ] **R7**: Constrained deployment from public `ghcr.io` or Docker Hub images with CPU/RAM limits, masked env vars, container ports only, and no leftover record on initial failure
- [ ] **R8**: Deterministic auto-placement onto online servers using allocated limits after `0.5 vCPU` / `1024 MB` OS reserve (max free allocatable RAM, lowest server id tie-break), pinned thereafter
- [ ] **R9**: Container lifecycle actions (start, stop, restart, delete, redeploy via `PUT /api/containers/{id}`) with Docker-assigned host ports and no auto-restart on crash
- [ ] **R10**: Live log streaming for running containers, last buffered logs with inactive-stream notice for stopped/crashed containers, and zero env var value leakage
- [ ] **R11**: Standard User live CPU/RAM usage, assigned limits, running-limit total, and remaining compute cap headroom
- [ ] **R12**: Hard compute cap enforcement blocking deploy/start when running limits plus requested limits exceed the user's cap
- [ ] **R13**: Cap-reduction 5-minute grace timer with immediate warning email and follow-up stop-report email (stops newest-started containers first if still over cap)
- [ ] **R14**: Heartbeat-based outage detection (15s heartbeat, 2-min silence excluding R5 shutdown) sending one email to Admin and affected users (no recovery email)
- [ ] **R15**: Container crash handling (no auto-restart) and one crash notification email per unexpected exit without cooldown/deduplication logic
- [ ] **R16**: Offline continuity (containers keep running locally when dashboard disconnects; UI shows last-known stats, **Offline** badge, disabled actions; API returns HTTP `409`, no action queue)
- [ ] **R17**: Complete UI-based workflows covering all states (`Pending`, `Running`, `Stopped`, `Crashed`, `Cap Exceeded`, `Offline` host), validation errors, and empty states with zero CLI steps

### Deferred (Post-v1.0 / Optional)

- **R18** (`[Could — build last; cut if behind]`): Optional persistent `https://<random-string>.morannon.systems` exposure via `cloudflared` — deferred until R1–R17 are complete and explicitly requested; managed exclusively via the Cloudflare API (no `ApplyTunnel` SignalR command).

### Out of Scope

- Container auto-migration or failover across servers during outages — containers remain pinned (R8, R14)
- Wake-on-LAN or remote server power-on — explicitly excluded (R5)
- Private container registries or registry auth token storage — public `ghcr.io` / Docker Hub only (R7)
- Docker privileged mode, host networking, and persistent volumes/mounts — security boundary (R7)
- Auto-restart on container crash and crash-alert cooldown/deduplication logic — explicitly excluded (R15)
- "Server back online" recovery emails after R14 heartbeats resume — explicitly excluded (R14)
- Self-service password change — Settings edits email only (R2)
- Admin-owned containers — Admin manages accounts and servers only (R3)
- Offline action queueing — actions remain disabled in UI and return HTTP `409` (R16)
- External Internet data feed (rubric item 8) — skipped per PRD §1
- Own-team (rubric 10–13) and cross-team (rubric 14–17) integrations — solo project / out of scope
- Billing, custom user-chosen domains, and manual server selection — out of scope for v1

## Context

- **Source of truth**: `docs/PRD.md` (manifest precedence `0`) is authoritative over `docs/ARCHITECTURE.md` (manifest precedence `1`). Resolved conflicts are recorded in `.planning/INGEST-CONFLICTS.md` and `.planning/intel/decisions.md`.
- **Current brownfield state**: Repo commit `89bb8e6` contains a working skeleton: `src/Server` (static SPA host only, empty `Features/*` folders), `src/Agent` (placeholder 1s `Worker`), `src/Contracts` (empty class library), `src/web` (React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + shadcn/ui `base-nova` starter), `tests/Server.Tests` (single placeholder xUnit test), and `deploy/` (`Dockerfile` implemented; `agent.service` and `install-agent.sh` placeholders). Locked runtime packages (EF Core/Npgsql, Data Protection EF Core keys, `Docker.DotNet`, SignalR server/client, Testcontainers PostgreSQL) are not yet installed.
- **Hardware & environment**: Two physical Ubuntu Server machines (`amd64` assumed) on the same home LAN, each reserving `0.5 vCPU` (`500` millicores) and `1024 MB` RAM for the host OS.
- **Course non-software deliverables**: Rubric items 18 (user manual), 19 (documentation/scientific paper), 20 (PowerPoint), and 21 (defense presentation) are mandatory outside the software repo and tracked separately.
- **Target deadline**: January 5, 2027 (defense date). Budget ceiling: `$100`.
- **Neon free-tier consideration**: Free tier grants 100 compute hrs/month with 5-min idle suspend. Keep live 15-second heartbeats and container stats in memory on the single backend replica and persist only state transitions / connect-disconnect timestamps so the DB can idle-suspend when appropriate without compromising durable state persistence.

## Constraints

- **Source of truth**: `docs/PRD.md` (precedence `0`) overrides `docs/ARCHITECTURE.md` (precedence `1`) on all conflicts — locked via `.planning/ingest-manifest.yaml`.
- **Tech stack**: ASP.NET Core (.NET 10), React/Vite/TypeScript with shadcn/ui built to static files served by `Server` (`src/Server/wwwroot/`, single origin, no CORS), PostgreSQL on Neon with EF Core/Npgsql, .NET Worker Service with `Docker.DotNet` under `systemd`, outbound SignalR WebSockets (`/hubs/agent`, `/hubs/logs`), cookie sessions with ASP.NET `PasswordHasher`, Brevo transactional HTTP email — locked per `AGENTS.md`.
- **Repository structure**: One root solution (`ServerWatch.slnx`) containing only `Server`, `Agent`, `Contracts`, and `Server.Tests`, plus `src/web` and `deploy`; do not add unrequested projects or layers — locked per `AGENTS.md`.
- **Azure hosting**: Azure Container Apps with `minReplicas = maxReplicas = 1`, Single active revision mode, `0.25 vCPU`, `0.5 GiB`, external HTTPS ingress, runtime secrets stored on the app — required so single-replica in-memory heartbeat and grace timers stay coherent without Redis.
- **Docker security**: Never enable privileged mode, host networking, or volumes/mounts; restart policy `no`; log rotation `max-size=10m`, `max-file=3`; anonymous pull from public `ghcr.io` and Docker Hub only — locked per `AGENTS.md` / R7 / R15.
- **OS reserve & math**: Reserve `0.5 vCPU` (`500` millicores) and `1024 MB` RAM per Ubuntu host; represent CPU as integer millicores (`0.5 vCPU = 500`); count running containers only for scheduling, quota display, and cap enforcement — locked per `AGENTS.md` / PRD R4, R8, R11, R12.
- **Forbidden behaviors**: Never auto-restart crashed containers (R15); never add crash-alert cooldown/deduplication logic (R15); never log or display env var values, request bodies, or command payloads (R7, R10); never add Wake-on-LAN or remote power-on (R5); never queue offline actions (R16); never send recovery emails (R14); never persist a container record on first-deploy failure (R7) — locked per `AGENTS.md` / `docs/PRD.md`.
- **Security & persistence**: Cookies `HttpOnly`, `Secure`, `SameSite=Strict`; rate-limit login; verify `security_stamp` and `is_disabled` on every request; hash 256-bit agent API keys; persist ASP.NET Data Protection keys in PostgreSQL (`data_protection_keys`) so redeploys do not invalidate encrypted env vars or sessions.
- **Deferred scope**: Keep R18 (`cloudflared` / `morannon.systems`) deferred until R1–R17 are complete and requested; do not include `ApplyTunnel` on `/hubs/agent`.
- **Timeline & budget**: January 5, 2027 defense deadline; `$100` budget ceiling.

## Key Decisions

<decisions>
Locked decisions from `.planning/intel/decisions.md`, `AGENTS.md`, and `.planning/INGEST-CONFLICTS.md`:

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| **DEC-manifest-precedence**: `docs/PRD.md` (`precedence: 0`) overrides `docs/ARCHITECTURE.md` (`precedence: 1`) | Resolves status-header mismatch and establishes single authoritative source of truth for all PRD-vs-SPEC differences | — Locked |
| **DEC-r18-cloudflare-api**: R18 (`cloudflared` / `morannon.systems`) deferred and managed exclusively via Cloudflare API (no `ApplyTunnel` SignalR command) | User resolution removing protocol ambiguity in `docs/ARCHITECTURE.md` §7 and keeping v1.0 focused on `[Must]` R1–R17 | — Locked |
| **Locked stack & single-origin hosting** | ASP.NET Core .NET 10 + static React/Vite/TS/shadcn/ui (`src/Server/wwwroot/`), Neon Postgres + EF Core/Npgsql, .NET Worker + `Docker.DotNet` + systemd, outbound SignalR WSS, cookie auth + `PasswordHasher`, Brevo HTTP API — avoids CORS, keeps one deployable container, opens zero home router ports | — Locked |
| **Single root solution (`ServerWatch.slnx`)** | Keep only `Server`, `Agent`, `Contracts`, `Server.Tests`, plus `src/web` and `deploy`; no unrequested projects or layers | — Locked |
| **Azure Container Apps single replica (`min = max = 1`, Single active revision)** | Keeps in-memory heartbeats, 2-min outage timers, and 5-min R13 timers coherent without Redis/distributed locks; runtime secrets on app | — Locked |
| **Host OS reserve (`0.5 vCPU` / `1024 MB`) & integer millicores** | Protects Ubuntu host stability and prevents floating-point quota rounding errors (`0.5 vCPU = 500`) | — Locked |
| **Hard security & runtime prohibitions (`AGENTS.md`)** | No privileged/host-net/volumes, no auto-restart on crash, no crash cooldown/dedup, no env var logging/display, no Wake-on-LAN, no offline action queue (HTTP `409`), no recovery emails | — Locked |
| **Running-only admission/quota math + `pg_advisory_xact_lock`** | PRD wins over SPEC `Pending` inclusion in capacity/quota math; `pg_advisory_xact_lock` retained solely for concurrency safety | — Locked |
| **No leftover DB record on first-deploy failure (R7)** | PRD wins over SPEC leaving a `Pending` record on failure; invalid/private image or start errors leave zero container rows persisted | — Locked |
| **R3 Delete/Disable vs R16 no-offline-queue** | R3 requires Delete to remove all containers before deleting the account; R16 returns HTTP `409` on disconnected commands with no action queue; stopping disabled/R13 targets on reconnect is desired-state reconciliation, not queued user actions | — Locked |
| **Durable Postgres state + Neon-friendly in-memory telemetry** | State persists across replica restarts (PRD §5) while avoiding DB writes on every 15-second telemetry tick (SPEC §11) | — Locked |
| **Compatible SPEC refinements retained** | Store DB enum `CapExceeded` (UI renders `Cap Exceeded`), return HTTP `403` on cross-user access (R6), map updates/redeploy to `PUT /api/containers/{id}`, use `boot_id` strictly for reboot-vs-crash distinction (no cooldown) | — Locked |
</decisions>

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition:**
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone:**
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state (users, feedback, metrics)

---
*Last updated: 2026-12-22 after project ingest initialization*
