# Requirements: Server Watch

**Defined:** 2026-12-22
**Source of Truth:** `docs/PRD.md` (precedence `0` > `docs/ARCHITECTURE.md` precedence `1`)
**Core Value:** Trusted users can deploy and manage strictly constrained, isolated containers across two home Ubuntu servers from a single web dashboard—with deterministic auto-placement, hard compute caps, reliable failure alerts, and zero manual CLI work.

## v1 Requirements

Active `[Must]` requirements for v1.0 release (R1–R17). Each maps to exactly one roadmap phase.

### Authentication, Navigation & Accounts

- [ ] **R1**: As any user, log in with a username and password; as the system, seed the initial Admin account securely on startup (`ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_EMAIL` with hashed password) if no Admin exists. Unauthenticated requests to non-login routes redirect to login; valid credentials start a role-scoped cookie session (`HttpOnly`, `Secure`, `SameSite=Strict`); invalid credentials return a generic error. Login endpoint is rate-limited. *(intel: `REQ-R1-auth-admin-seeding`)*
- [ ] **R2**: As any user, access a navigation menu from all authenticated views containing Settings (all users), Account Administration (Admin only), and Log Off (all users). Settings displays read-only account details (username, role, and compute cap for Standard Users) and allows editing only the email address (rejecting empty/malformed emails; no password change). Log Off ends the session and returns to login. *(intel: `REQ-R2-settings-navigation-logout`)*
- [ ] **R3**: As an Admin, create, update compute caps for, disable, and delete Standard User accounts (Admin account cannot deploy containers). Creation requires username, password, email, and compute cap (`vCPU` + `MB` RAM); cap updates immediately govern deploy/start checks and trigger R13 when lowered below running limits; disabling invalidates session immediately (via `security_stamp` / `is_disabled`), blocks login, and stops all running containers; deleting removes all of the user's containers (and any R18 tunnel routes) before deleting the account. *(intel: `REQ-R3-account-and-cap-management`)*

### Constrained Deployment & Container Lifecycle

- [ ] **R7**: As a Standard User, deploy containers from public `ghcr.io` or public Docker Hub images with `vCPU` limit (default `0.5 vCPU` / `500m`), `RAM` limit (default `512 MB`), optional env var key-value pairs, and optional container port(s) only (Docker assigns free host ports). Docker enforces `NanoCpus`, `Memory` = `MemorySwap`, restart policy `no`, log rotation (`max-size=10m`, `max-file=3`), and excludes privileged mode, host networking, and volumes/mounts. Env var values are encrypted with persisted Data Protection keys, masked in UI, and never written to logs. Invalid/private images or failed first deploys return an error without leaving a container record persisted. *(intel: `REQ-R7-constrained-image-deployment`)*
- [ ] **R8**: As a Standard User, have containers auto-scheduled deterministically onto an eligible online Ubuntu server with no server picker in the deploy form. Free allocatable capacity equals server total minus OS reserve (`0.5 vCPU` / `500m`, `1024 MB` RAM) minus sum of limits of **running** containers on that server. Filter to online servers fitting both requested `vCPU` and `RAM`; pick the one with more free allocatable RAM (tie-break deterministically by lowest server id); reject only if neither online server fits both limits. Deployed containers remain pinned to their assigned server. *(intel: `REQ-R8-deterministic-placement`)*
- [ ] **R9**: As a Standard User, start, stop, restart, delete, and redeploy owned containers via UI (updates/redeploy map to `PUT /api/containers/{id}`, no separate `/redeploy` route). Delete removes the container and releases its host port (and any R18 subdomain); Redeploy pulls the new image before replacing the old container (keeping old on pull failure) and preserves masked env vars left unchanged, replaces typed ones, and removes deleted ones. If Redeploy removes the HTTP port used for R18, exposure auto-disables. UI displays Docker's re-reported assigned host port(s). Crashed containers do not auto-restart. *(intel: `REQ-R9-container-lifecycle`)*

### Monitoring, Logs, Quotas & Isolation

- [ ] **R4**: As an Admin, view both Ubuntu servers with online/offline status, live (or last-known) CPU/RAM usage, allocated limit totals against allocatable capacity (after `0.5 vCPU` / `1024 MB` OS reserve), and a per-user/per-container breakdown of live usage and assigned limits. *(intel: `REQ-R4-server-monitoring`)*
- [ ] **R6**: As a Standard User, have zero visibility into other users' containers, logs, metrics, or aggregate server-wide CPU/RAM metrics. Container queries filter by `owner_id`; direct URL/API access to another user's resource returns HTTP `403`. *(intel: `REQ-R6-user-isolation`)*
- [ ] **R10**: As a Standard User, stream live logs over `/hubs/logs` for running containers without page refresh, and view the last buffered Docker logs with an inactive-stream notice for stopped or crashed containers. Env var values are never emitted in platform or agent logs. *(intel: `REQ-R10-safe-logs`)*
- [ ] **R11**: As a Standard User, view live (or last-known) CPU/RAM usage for each owned container, assigned limits, sum of limits for currently **running** containers, and remaining `vCPU`/`MB` RAM headroom under the user's compute cap. *(intel: `REQ-R11-quota-display`)*

### Cap Enforcement, Alerts & Offline Continuity

- [ ] **R12**: As a Standard User, have deploy and start actions hard-blocked if `(sum of limits of running containers) + (requested container limits)` exceeds `user cap` for either `vCPU` or `MB` RAM, returning an error stating insufficient compute remains on the user's compute plan (distinct from insufficient online server capacity). Stopped containers do not count toward the cap. Uses `pg_advisory_xact_lock` inside a DB transaction to prevent parallel double-booking. *(intel: `REQ-R12-cap-enforcement`)*
- [ ] **R13**: As a Standard User, when Admin lowers the compute cap below running limits, receive an immediate warning email (email 1) and have a 5-minute grace window (`cap_enforce_at`). If running limits still exceed the new cap at deadline, the system stops the most recently started running container(s) until within cap (marking them `CapExceeded` / displayed `Cap Exceeded`) and sends a second email (email 2) listing stopped containers, new cap, and reason. No second email is sent if resolved before deadline. *(intel: `REQ-R13-cap-reduction-emails`)*
- [ ] **R14**: As an Admin and affected Standard User, receive one email notification if a server misses 15-second heartbeats for 2 minutes (excluding Admin-initiated R5 shutdown). Admin email names server and affected users/containers; each affected user email names their containers on that server with wording *"server unreachable, containers may be stopped"*. Containers stay pinned (no migration). No "server back online" recovery email is sent when heartbeats resume. *(intel: `REQ-R14-outage-emails`)*
- [ ] **R15**: As a Standard User, when an owned container exits unexpectedly while its host server remains online, leave the container stopped (no auto-restart) and send one email to the owning user without cooldown or deduplication logic. (`boot_id` comparison distinguishes host reboot from container crash; transition-into-`Crashed` avoids replay noise without acting as a cooldown.) *(intel: `REQ-R15-crash-emails`)*
- [ ] **R16**: As a user, have running containers continue operating locally on Ubuntu servers when the cloud dashboard disconnects. UI displays last-known stats, an **Offline** badge, and disables all state-changing actions for unreachable servers; disconnected API commands return HTTP `409` with no action queue. *(intel: `REQ-R16-offline-continuity`)*

### Server Shutdown/Recovery & UI Completeness

- [ ] **R5**: As an Admin, stop/shut down either Ubuntu server from the dashboard with explicit confirmation (setting `ShuttingDown`/`ShutDown`, suppressing R14 alerts, running `systemctl poweroff` via agent, with no Wake-on-LAN or remote power-on). When manually powered back on and reconnected with a new `boot_id`, containers that were `Running` prior to shutdown auto-restart oldest-started first, skipping disabled owners, explicitly stopped containers, and containers whose restart would exceed their owner's current compute cap. *(intel: `REQ-R5-shutdown-and-recovery`)*
- [ ] **R17**: As an evaluator or user, perform every workflow and see every state (`Pending`, `Running`, `Stopped`, `Crashed`, `Cap Exceeded`, `Offline` host badge), form validation error, and empty state inside the web UI with zero CLI steps. DB enum `CapExceeded` renders in UI as `Cap Exceeded`. *(intel: `REQ-R17-ui-based-workflows`)*

## v2 / Deferred Requirements

Tracked in PRD but explicitly deferred until R1–R17 are complete and requested. Not part of active v1.0 phases.

### Public Tunnel Exposure

- **R18** (`[Could — build last; cut if behind]`, deferred): As a Standard User, optionally expose any owned container at a persistent `https://<random-string>.morannon.systems` URL via `cloudflared` (one remotely managed tunnel per Ubuntu server). Settings tab lets user pick one HTTP port and toggle exposure; subdomain stays identical across stop/start/restart/redeploy (remains reserved if auto-disabled by R9) and is released only on delete. Managed exclusively via the **Cloudflare API** from the backend (no `ApplyTunnel` SignalR command on `/hubs/agent`). *(intel: `REQ-R18-cloudflare-tunnel-exposure`; decision: `DEC-r18-cloudflare-api`)*

## Out of Scope

| Feature | Reason |
|---------|--------|
| Container auto-migration / failover | Containers stay pinned to assigned server (R8, R14) |
| Wake-on-LAN / remote power-on | Explicitly excluded by PRD R5 & `AGENTS.md` |
| Private container registries / auth tokens | Public `ghcr.io` and Docker Hub only (R7) |
| Privileged mode, host networking, volumes/mounts | Hard security boundary (R7, `AGENTS.md`) |
| Auto-restart on container crash | Explicitly excluded by PRD R15 & `AGENTS.md` |
| Crash-alert cooldown / deduplication logic | Explicitly excluded by PRD R15 & PRD §7 |
| "Server back online" recovery emails | Explicitly excluded by PRD R14 & `AGENTS.md` |
| Self-service password change | Settings edits email only (R2) |
| Admin-owned containers | Admin manages accounts/servers only (R3) |
| Offline action queueing | Actions disabled in UI; API returns HTTP `409` (R16, `AGENTS.md`) |
| External Internet data feed (rubric item 8) | Skipped per PRD §1 |
| Own-team / cross-team integrations (rubric 10–17) | Solo project / out of scope per PRD §1 |
| Billing, custom user domains, manual server picker | Out of scope for v1 per PRD §7 |

## Traceability

Which active v1.0 phase delivers each requirement. Every active requirement maps to exactly one phase.

| Requirement | Intel ID | Phase | Status |
|-------------|----------|-------|--------|
| R1 | `REQ-R1-auth-admin-seeding` | Phase 1 | Pending |
| R2 | `REQ-R2-settings-navigation-logout` | Phase 1 | Pending |
| R3 | `REQ-R3-account-and-cap-management` | Phase 1 | Pending |
| R7 | `REQ-R7-constrained-image-deployment` | Phase 2 | Pending |
| R8 | `REQ-R8-deterministic-placement` | Phase 2 | Pending |
| R9 | `REQ-R9-container-lifecycle` | Phase 2 | Pending |
| R4 | `REQ-R4-server-monitoring` | Phase 3 | Pending |
| R6 | `REQ-R6-user-isolation` | Phase 3 | Pending |
| R10 | `REQ-R10-safe-logs` | Phase 3 | Pending |
| R11 | `REQ-R11-quota-display` | Phase 3 | Pending |
| R12 | `REQ-R12-cap-enforcement` | Phase 4 | Pending |
| R13 | `REQ-R13-cap-reduction-emails` | Phase 4 | Pending |
| R14 | `REQ-R14-outage-emails` | Phase 4 | Pending |
| R15 | `REQ-R15-crash-emails` | Phase 4 | Pending |
| R16 | `REQ-R16-offline-continuity` | Phase 4 | Pending |
| R5 | `REQ-R5-shutdown-and-recovery` | Phase 5 | Pending |
| R17 | `REQ-R17-ui-based-workflows` | Phase 5 | Pending |
| R18 | `REQ-R18-cloudflare-tunnel-exposure` | Deferred (Post-v1.0) | Deferred |

**Coverage:**
- Active v1.0 requirements (`[Must]`): **17 total**
- Mapped to active phases: **17/17** ✓
- Unmapped / orphaned: **0** ✓
- Deferred optional requirements (`[Could]`): **1** (R18 — excluded from active v1.0 until R1–R17 complete & requested)

---
*Requirements defined: 2026-12-22*
*Last updated: 2026-12-22 after roadmap creation*
