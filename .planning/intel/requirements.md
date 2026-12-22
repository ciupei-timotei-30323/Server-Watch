# Requirements (PRD Intel)

Extracted from `docs/PRD.md` (precedence `0`, authoritative source of truth per `.planning/ingest-manifest.yaml`). Compatible non-contradicting refinements from `docs/ARCHITECTURE.md` (precedence `1`) are explicitly labeled as subordinated SPEC notes.

## REQ-R1-auth-admin-seeding
- source: docs/PRD.md (R1 [Must])
- description: As any user, log in with a username and password; as the system, seed the initial Admin account securely so unauthorized visitors cannot access the dashboard.
- acceptance: Unauthenticated requests to non-login routes redirect to login; valid credentials start a role-scoped session (Admin or Standard User); invalid credentials return a generic error. On startup, if no Admin exists in Postgres, the backend creates one from `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_EMAIL` (Azure Container Apps secrets) with a hashed password.
- scope: authentication, sessions, Admin seeding

## REQ-R2-settings-navigation-logout
- source: docs/PRD.md (R2 [Must])
- description: As any user, have a navigation menu with Settings, Account Administration (Admin only), and Log Off.
- acceptance: Menu is reachable from all authenticated views; Settings and Log Off appear for all users; Account Administration is visible and accessible only to Admin; Settings displays read-only account details (username, role, and compute cap for Standard Users) and allows editing only the user's email address (rejecting empty or malformed emails; password change is not included); Log Off ends the session and returns to login.
- scope: navigation, settings, email edit, logout

## REQ-R3-account-and-cap-management
- source: docs/PRD.md (R3 [Must])
- description: As an Admin, create, update compute caps for, disable, and delete standard user accounts to control access and resource quotas.
- acceptance: Account creation requires username, password, email, and compute cap (`vCPU` + `MB` RAM); Admin account itself cannot deploy containers; updating a cap immediately governs deploy/start checks and triggers R13 if lowered below running limits; disabling a user blocks login and stops all of their running containers; deleting removes all of their containers (and any R18 tunnel routes) before deleting the account. (PRD wins over SPEC §8 proposal to refuse user Delete while a container is on an offline server.)
- scope: admin user management, compute caps, disable, delete

## REQ-R4-server-monitoring
- source: docs/PRD.md (R4 [Must])
- description: As an Admin, view CPU and RAM consumption for both Ubuntu servers broken down by user and by container to inspect hardware load and allocation.
- acceptance: Admin view shows both servers with online/offline status, live (or last-known) CPU/RAM usage, allocated limit totals against allocatable capacity (after `0.5 vCPU` and `1024 MB` OS reserve), and a per-user/per-container breakdown of live usage and assigned limits.
- scope: admin server monitoring, OS reserve, per-user/per-container breakdown

## REQ-R5-shutdown-and-recovery
- source: docs/PRD.md (R5 [Must])
- description: As an Admin, stop/shut down either Ubuntu server from the dashboard and have eligible previously running containers auto-restart when it powers back on.
- acceptance: Shutdown requires explicit confirmation, sets server state to shutting-down/offline, suppresses R14 alerts, and provides no Wake-on-LAN or remote power-on control. When a shut-down server is manually powered back on and reconnects, containers that were `Running` prior to shutdown auto-restart, except containers owned by a user who is currently disabled or containers whose restart would exceed their owner's current compute cap (containers explicitly stopped beforehand stay stopped). Per PRD §9 assumption 6, if only a subset fits after a cap reduction, restart oldest-started first.
- scope: server shutdown, recovery, auto-restart, no Wake-on-LAN

## REQ-R6-user-isolation
- source: docs/PRD.md (R6 [Must])
- description: As a Standard User, have zero visibility into other users' resources and server-wide metrics so workloads remain isolated.
- acceptance: Standard users cannot view, search, inspect, or control another user's containers, logs, or metrics, nor view aggregate server CPU/RAM metrics; direct URL/API access to another user's resource returns an authorization error. Compatible SPEC refinement (`docs/ARCHITECTURE.md` §10): return HTTP `403` for another user's resource.
- scope: authorization, multi-user isolation

## REQ-R7-constrained-image-deployment
- source: docs/PRD.md (R7 [Must])
- description: As a Standard User, deploy containers from public `ghcr.io` or public Docker registry images with resource limits, optional env vars, and container ports so applications run within hard bounds.
- acceptance: Deploy form accepts image reference, `vCPU` limit (default `0.5 vCPU`), `RAM` limit (default `512 MB`), optional env var key-value pairs, and optional container port(s) only (Docker assigns free host ports); Docker enforces `--cpus` and `--memory`; privileged mode, host networking, and volumes are excluded; env var values are masked in the UI and never written to logs; invalid/private images return an error without creating a container record. (PRD wins over SPEC §5/§8 inserting a `Pending` row prior to pull/start: no container record may remain on error.)
- scope: container deployment, image constraints, env masking, Docker limits

## REQ-R8-deterministic-placement
- source: docs/PRD.md (R8 [Must])
- description: As a Standard User, have containers auto-scheduled onto an eligible Ubuntu server based on allocated limits so placement is deterministic without manual server selection.
- acceptance: No server picker appears in the deploy form. Each server's free allocatable capacity equals total server capacity minus OS reserve (`0.5 vCPU`, `1024 MB` RAM) minus the sum of configured limits of running containers on that server (not live host free memory; PRD wins over SPEC §6 counting `Pending` containers). Filter to online servers fitting both requested `vCPU` and `RAM`: if only one fits, deploy there; if both fit, pick the one with more free allocatable RAM (tie-break deterministically; SPEC §6 uses lowest server id); reject only if neither online server fits both limits. Deployed containers remain pinned to their assigned server.
- scope: scheduler, auto-placement, OS reserve, pinning

## REQ-R9-container-lifecycle
- source: docs/PRD.md (R9 [Must])
- description: As a Standard User, start, stop, restart, delete, and redeploy owned containers to control their full lifecycle.
- acceptance: Actions update container state on host and UI; Delete removes the container and releases its host port and R18 subdomain (if any); Redeploy updates image/config/limits/env vars/ports (leaving a masked env var field unchanged keeps its existing value, typing replaces it, removing deletes it); if Redeploy removes the HTTP port selected for R18, R18 exposure auto-disables; UI displays Docker's assigned host port(s); crashed containers do not auto-restart. Compatible SPEC refinement (`docs/ARCHITECTURE.md` §7, §9): updates/redeploy map to `PUT /api/containers/{id}` (no separate `/redeploy` route), and Docker may assign a different host port after restart so ports are re-reported on every start.
- scope: container lifecycle, redeploy, env editing, host ports

## REQ-R10-safe-logs
- source: docs/PRD.md (R10 [Must])
- description: As a Standard User, view live logs for running containers and the last buffered logs for stopped or crashed containers to diagnose startup and runtime issues.
- acceptance: Opening logs for a running container streams new lines without page refresh; opening logs for a stopped or crashed container displays an inactive-stream notice together with the last buffered Docker logs; env var values are never emitted in platform or agent logs.
- scope: live log streaming, buffered logs, secret redaction

## REQ-R11-quota-display
- source: docs/PRD.md (R11 [Must])
- description: As a Standard User, view live CPU/RAM usage for each owned container alongside allocated running-limit total and compute cap so remaining quota is clear.
- acceptance: UI displays per-container live (or last-known) CPU/RAM usage, per-container assigned limits, sum of limits for currently running containers (PRD wins over SPEC §6 counting `Pending` containers), and remaining `vCPU`/`MB` RAM headroom under the user's cap.
- scope: user metrics, quota display, running limits

## REQ-R12-cap-enforcement
- source: docs/PRD.md (R12 [Must])
- description: As a Standard User, block deploying or starting any container whose limits would exceed the user's compute cap so the cap acts as a hard block.
- acceptance: On deploy or start, if `(sum of limits of running containers) + (requested container limits)` exceeds `user cap` for either `vCPU` or `MB` RAM, the action is blocked with an error stating insufficient compute remains on the user's compute plan. Stopped containers do not count toward the cap. (PRD wins over SPEC §6 counting `Pending` containers and keeps deploy and start as primary scope; SPEC's `pg_advisory_xact_lock` is retained as a non-contradicting transaction concurrency mechanism, and SPEC's unified `AdmissionService` checks for restart/redeploy/auto-resume are subordinated compatibility notes consistent with R5.)
- scope: compute cap enforcement, admission checks

## REQ-R13-cap-reduction-emails
- source: docs/PRD.md (R13 [Must])
- description: As a Standard User, receive a 5-minute warning email and a follow-up stop-report email when Admin lowers the compute cap below the running total.
- acceptance: Because Docker `--cpus` and `--memory` prevent runtime spikes past container limits, cap breach occurs only when Admin lowers a cap below the user's running-limit sum. Lowering triggers an immediate warning email (email 1). If running limits still exceed the new cap after 5 minutes, the system stops the most recently started running container(s) until total running limits fit within the cap and sends a second email (email 2) listing each stopped container, the new cap, and the reason. No second email is sent if the user brings usage within cap before the timer expires.
- scope: cap reduction grace timer, transactional emails, auto-stop

## REQ-R14-outage-emails
- source: docs/PRD.md (R14 [Must])
- description: As an Admin and affected Standard User, receive one email notification if a server becomes unreachable unexpectedly.
- acceptance: Agents send a heartbeat every 15 seconds. Two minutes without a heartbeat (excluding Admin-initiated shutdown via R5) sends one email to Admin (naming the server and affected users/containers) and one email to each affected user (naming their containers on that server). Message wording states "server unreachable, containers may be stopped". Containers stay pinned to that server (no auto-migration). No "server back online" recovery email is sent when heartbeats resume.
- scope: heartbeats, outage detection, transactional emails, no recovery email

## REQ-R15-crash-emails
- source: docs/PRD.md (R15 [Must])
- description: As a Standard User, receive one email notification when one of their containers crashes on its own to inspect buffered logs.
- acceptance: Any unexpected non-user-initiated container exit while its host server remains online leaves the container stopped (no auto-restart) and sends one email to the owning user without cooldown/deduplication logic. (PRD wins over any cooldown/deduplication semantics; SPEC §7 `boot_id` reboot-vs-crash distinction and transition-into-`Crashed` replay guard are subordinated as non-cooldown protocol implementation notes.)
- scope: container crash handling, no auto-restart, crash email

## REQ-R16-offline-continuity
- source: docs/PRD.md (R16 [Must])
- description: As a user, have running containers continue running locally if the cloud dashboard disconnects while the UI reflects offline state explicitly.
- acceptance: Disconnecting Azure Container Apps from the home network leaves running containers operational on the Ubuntu servers; UI displays last-known stats, an **Offline** badge, and disables all state-changing actions for unreachable servers with no action queue.
- scope: offline continuity, UI offline badge, no action queueing

## REQ-R17-ui-based-workflows
- source: docs/PRD.md (R17 [Must])
- description: As an evaluator or user, handle every workflow, state, and error inside the web UI with zero CLI steps.
- acceptance: All container states (`Pending`, `Running`, `Stopped`, `Crashed`, `Cap Exceeded`, `Offline` host), form validation errors, and empty states render explicitly in the UI; no CLI usage is needed for standard or admin tasks. Compatible SPEC refinement (`docs/ARCHITECTURE.md` §5): DB enum stores `CapExceeded` and renders in UI as `Cap Exceeded`.
- scope: UI completeness, states, validation, empty states

## REQ-R18-cloudflare-tunnel-exposure
- source: docs/PRD.md (R18 [Could — build last; cut if behind]); user resolution in .planning/intel/decisions.md
- description: As a Standard User, optionally expose any owned container at a persistent `https://<random-string>.morannon.systems` URL via Cloudflare Tunnel. Deferred until R1–R17 are complete and requested.
- acceptance: Container Settings tab lets the user pick one HTTP container port and toggle public access; system assigns one unique subdomain under `morannon.systems` per container backed by one Cloudflare Tunnel per Ubuntu server; subdomain stays identical across stop, start, restart, and redeploy (and remains reserved if auto-disabled by R9), and is released only when the container is deleted. Managed exclusively via the Cloudflare API (no `ApplyTunnel` SignalR command).
- scope: Cloudflare Tunnel, persistent subdomain, deferred scope
