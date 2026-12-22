# Roadmap: Server Watch

## Overview

Server Watch delivers a single-solution, zero-CLI web dashboard for managing strictly constrained Docker containers across two physical Ubuntu home servers. Across 5 active v1.0 phases (aligned with dependency order and the 14-day reference schedule), the roadmap builds from PostgreSQL/auth/account administration (Phase 1), through outbound host agents and deterministic constrained container lifecycle (Phase 2), live monitoring, logs, quotas, and user isolation (Phase 3), hard cap enforcement, transactional email alerts, and offline continuity (Phase 4), to Admin server shutdown/recovery and complete UI-based verification across all states (Phase 5). Optional public tunnel exposure (**R18**) stays deferred outside active v1.0 phases until R1–R17 are complete and explicitly requested.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3, 4, 5): Active v1.0 milestone work (`[Must]` requirements R1–R17)
- Decimal phases (e.g., 2.1): Urgent insertions (marked with INSERTED)

- [ ] **Phase 1: Auth, Navigation & Account Administration** - Wire Postgres/EF Core + Data Protection persistence, cookie auth with startup Admin seeding, navigation/Settings/Log Off, Admin user & cap management, and baseline Azure Container Apps deployment (R1, R2, R3).
- [ ] **Phase 2: Host Agents, Constrained Deploy & Container Lifecycle** - Build shared `Contracts`, outbound `/hubs/agent` WSS connection, `Docker.DotNet` agent + systemd installer, deterministic auto-placement with OS reserve, public-image constrained deploy, full lifecycle/redeploy, and wire user disable/delete teardown (R7, R8, R9).
- [ ] **Phase 3: Monitoring, Live Logs, Quotas & User Isolation** - Implement 15-second in-memory telemetry heartbeats, Admin per-server/per-user/per-container monitoring, Standard User quota headroom display, `/hubs/logs` live/buffered streaming without secret leakage, and strict `owner_id` / HTTP `403` isolation (R4, R6, R10, R11).
- [ ] **Phase 4: Cap Enforcement, Alerts & Offline Continuity** - Add transaction-locked `AdmissionService` cap blocking, Brevo `email_outbox`, R13 5-minute cap-reduction grace/auto-stop emails, R14 2-minute outage emails (no recovery email), R15 crash emails (no auto-restart, no cooldown), and R16 offline UI/HTTP `409` continuity (R12, R13, R14, R15, R16).
- [ ] **Phase 5: Server Shutdown/Recovery & End-to-End UI Completeness** - Implement Admin-confirmed server shutdown and selective `boot_id`-based auto-restart on manual power-on, complete all UI states/validation/empty states with zero CLI steps, and verify end-to-end with unit, Testcontainers integration, and dual-server tests (R5, R17).

## Phase Details

### Phase 1: Auth, Navigation & Account Administration
**Goal**: Users can securely log in, manage their email or log off from any authenticated page, and Admin can provision and govern Standard User accounts and compute caps on a durable Postgres-backed deployment.
**Depends on**: Nothing (first phase)
**Requirements**: R1, R2, R3
**Success Criteria** (what must be TRUE):
  1. Unauthenticated requests to non-login routes redirect to the login page; valid credentials start an `HttpOnly`, `Secure`, `SameSite=Strict` role-scoped session, invalid credentials return a generic error, and login is rate-limited.
  2. On first startup with no Admin in Postgres, the backend creates the Admin account from `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_EMAIL` with a `PasswordHasher` hash, while ASP.NET Data Protection keys persist in Postgres (`data_protection_keys`) across restarts.
  3. Every authenticated view displays a navigation menu with Settings and Log Off for all users and Account Administration for Admin only; Settings shows read-only account details (including compute cap for Standard Users) and updates only the user's email address (rejecting empty/malformed emails).
  4. Admin can create Standard Users (username, password, email, `vCPU` millicores + `MB` RAM cap), update compute caps, disable accounts (immediately invalidating sessions and blocking login), and delete accounts; Admin cannot deploy containers. *(Note: stopping/removing owned containers on Disable/Delete activates once container runtime ships in Phase 2.)*
  5. Baseline single-container app (`deploy/Dockerfile`, `src/Server/wwwroot/`) builds cleanly and is ready for Azure Container Apps deployment (`minReplicas = maxReplicas = 1`, Single active revision mode, runtime secrets configured).
**Plans**: TBD
**UI hint**: yes

### Phase 2: Host Agents, Constrained Deploy & Container Lifecycle
**Goal**: Standard Users can deploy public-image containers with enforced Docker limits, deterministic auto-placement, masked env vars, and full lifecycle/redeploy controls through outbound-connected Ubuntu host agents.
**Depends on**: Phase 1
**Requirements**: R7, R8, R9
**Success Criteria** (what must be TRUE):
  1. Both Ubuntu host agents (`src/Agent` + `deploy/agent.service` + `deploy/install-agent.sh`) authenticate outbound over WSS to `/hubs/agent` using hashed 256-bit API keys and report `Hello` (boot id, host totals, container inventory) using shared `src/Contracts` DTOs/interfaces.
  2. A Standard User can deploy a public `ghcr.io` or Docker Hub image with `vCPU` (default `0.5 vCPU` / `500m`), `RAM` (default `512 MB`), optional env var key-value pairs (encrypted at rest, masked in UI, never logged), and optional container port(s) only; Docker enforces `NanoCpus`, `Memory` = `MemorySwap`, restart policy `no`, log rotation (`max-size=10m`, `max-file=3`), dynamic host port assignment, and excludes privileged mode, host networking, and volumes.
  3. Deploy rejects invalid/private images or failed pulls/starts with a clear error and leaves **zero** container records persisted in Postgres.
  4. Deploy shows no server picker and auto-schedules deterministically to the online server fitting both requested `vCPU` and `RAM` after reserving `0.5 vCPU` (`500m`) and `1024 MB` RAM (counting running containers only), choosing the server with more free allocatable RAM (tie-break: lowest server id) and pinning the container to that server.
  5. Standard Users can start, stop, restart, delete, and redeploy (`PUT /api/containers/{id}`) owned containers; redeploy pulls the new image before replacing the old container (keeping old on pull failure), preserves unchanged masked env vars, replaces typed ones, removes deleted ones, and UI displays Docker's re-reported assigned host port(s). User Disable/Delete from Phase 1 now stops/removes owned containers.
**Plans**: TBD
**UI hint**: yes

### Phase 3: Monitoring, Live Logs, Quotas & User Isolation
**Goal**: Admin has full visibility across both Ubuntu servers and workloads, Standard Users see live container metrics, safe streaming/buffered logs, and remaining quota headroom, and users are strictly isolated from one another and server-wide metrics.
**Depends on**: Phase 2
**Requirements**: R4, R6, R10, R11
**Success Criteria** (what must be TRUE):
  1. Agents emit `Heartbeat` every 15 seconds kept in memory on the single backend replica (avoiding unnecessary Neon DB writes per tick), and the UI refreshes state and metrics every 5 seconds.
  2. Admin sees both Ubuntu servers with online/offline status, live (or last-known) CPU/RAM usage, allocated limit totals against allocatable capacity (after `0.5 vCPU` / `1024 MB` OS reserve), and a per-user/per-container breakdown of live usage and assigned limits.
  3. Standard Users see live (or last-known) CPU/RAM usage per owned container, assigned limits, running-limit total (running containers only), and remaining `vCPU`/`MB` RAM headroom under their cap.
  4. Standard Users can stream live logs over `/hubs/logs` for running containers without refreshing, view last buffered Docker logs with an inactive-stream notice for stopped/crashed containers, and never see env var values in UI, API responses, or platform/agent logs.
  5. Standard Users cannot view, search, inspect, or control another user's containers, logs, or metrics, nor view aggregate server CPU/RAM metrics; direct URL/API access to another user's resource returns HTTP `403`.
**Plans**: TBD
**UI hint**: yes

### Phase 4: Cap Enforcement, Alerts & Offline Continuity
**Goal**: Hard compute cap enforcement, transactional email alerts for cap reductions, server outages, and container crashes, and explicit offline continuity operate reliably without queueing actions or leaking secrets.
**Depends on**: Phase 3
**Requirements**: R12, R13, R14, R15, R16
**Success Criteria** (what must be TRUE):
  1. Deploy and start requests are hard-blocked inside a Postgres transaction holding `pg_advisory_xact_lock` when `(sum of running container limits) + (requested limits)` exceeds the user's `vCPU` or `MB` RAM cap, returning an error that clearly distinguishes user compute cap exhaustion from insufficient online server capacity (stopped containers do not count).
  2. Lowering a user's compute cap below running limits sends an immediate Brevo warning email (via `email_outbox`) and starts a 5-minute grace timer (`cap_enforce_at`); if still over cap at deadline, the newest-started running container(s) stop (state `CapExceeded`, UI `Cap Exceeded`) and one follow-up report email lists stopped containers, new cap, and reason. No second email is sent if resolved before deadline.
  3. Missing 15-second heartbeats for 2 minutes on an `Active` server sends one unreachable email to Admin (server + affected users/containers) and one to each affected user (*"server unreachable, containers may be stopped"*), keeps containers pinned, and sends **no** "server back online" recovery email when heartbeats resume.
  4. Any unexpected non-user-initiated container exit while the host remains online leaves the container stopped (no auto-restart) and sends one crash email to the owner without cooldown or deduplication logic (`boot_id` comparison distinguishes host reboot from crash).
  5. Disconnecting the backend from a home server leaves running containers executing locally; the UI displays last-known stats, an **Offline** badge, and disables all state-changing actions for that server while disconnected API calls return HTTP `409` with no action queue.
**Plans**: TBD
**UI hint**: yes

### Phase 5: Server Shutdown/Recovery & End-to-End UI Completeness
**Goal**: Admin can safely shut down Ubuntu servers with selective auto-recovery on manual power-on, and every workflow, container state, validation error, and empty state is operable inside the web UI with zero CLI steps and verified end-to-end.
**Depends on**: Phase 4
**Requirements**: R5, R17
**Success Criteria** (what must be TRUE):
  1. Admin can trigger shutdown of either Ubuntu server with explicit confirmation; the server transitions to `ShuttingDown`/`ShutDown`, R14 alerts are suppressed, running containers are marked `resume_after_boot`, the agent stops containers and runs `systemctl poweroff`, and no Wake-on-LAN or remote power-on control exists.
  2. When a shut-down server is manually powered back on and reconnects with a new `boot_id`, containers that were `Running` prior to shutdown auto-restart **oldest-started first**, skipping explicitly stopped containers, containers owned by disabled users, and containers whose restart would exceed their owner's current compute cap.
  3. Every workflow (Admin and Standard User) executes exclusively in the web UI with zero CLI steps, explicitly rendering all container states (`Pending`, `Running`, `Stopped`, `Crashed`, `Cap Exceeded`, `Offline` host badge), form validation errors (zero/negative/non-numeric limits, oversized limits, duplicate usernames, malformed emails), and empty states (zero-container User deploy prompt; zero-container Admin view showing both servers and OS reserve).
  4. Automated unit tests (admission, scheduler, R13 stop selection, R5 resume ordering) and Testcontainers PostgreSQL integration tests (isolation/HTTP `403`, fake-agent reconciliation) pass, and end-to-end manual verification covers deploy, crash, network unplug, Admin shutdown, and manual power-on across both Ubuntu servers.
**Plans**: TBD
**UI hint**: yes

## Deferred (Post-v1.0 / Optional)

*Explicitly excluded from active v1.0 phases until R1–R17 are complete and requested.*

- **R18: Cloudflare Tunnel Public Exposure** (`[Could — build last; cut if behind]`)
  - Scope: Persistent `https://<random-string>.morannon.systems` URL per container via `cloudflared` (one remotely managed tunnel per Ubuntu server); Settings tab HTTP port picker and toggle; subdomain persists across stop/start/restart/redeploy (remains reserved if auto-disabled by R9) and is released only on delete.
  - Locked decision (`DEC-r18-cloudflare-api`): Managed exclusively via the **Cloudflare API** from `src/Server/Features/Tunnels/`. Do **not** add an `ApplyTunnel` SignalR command on `/hubs/agent`.
  - Required deferred secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_ZONE_ID`.

## Progress

**Execution Order:**
Active v1.0 phases execute in numeric order: 1 → 2 → 3 → 4 → 5 (R18 remains deferred until R1–R17 complete and requested).

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Auth, Navigation & Account Administration | 0/TBD | Not started | - |
| 2. Host Agents, Constrained Deploy & Container Lifecycle | 0/TBD | Not started | - |
| 3. Monitoring, Live Logs, Quotas & User Isolation | 0/TBD | Not started | - |
| 4. Cap Enforcement, Alerts & Offline Continuity | 0/TBD | Not started | - |
| 5. Server Shutdown/Recovery & End-to-End UI Completeness | 0/TBD | Not started | - |
