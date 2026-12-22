# Context Notes (Topic-Keyed)

No `DOC`-classified documents were present in `.planning/intel/classifications/`; narrative context below is extracted verbatim/faithfully from `docs/PRD.md` (precedence `0`) and `docs/ARCHITECTURE.md` (precedence `1`) with source attribution.

## Problem, Course Context & Rubric Scope
- source: docs/PRD.md §1
- Problem: Running and sharing applications across two separate physical Ubuntu home servers requires manual server-by-server administration, provides no built-in per-user isolation or hard resource quotas, and sends no alerts when a container crashes or a server becomes unreachable.
- Current workaround: `[TBD]` (Assumption: manual per-server management over the local network.)
- Why now / Why build it: Solo university project for *Rețele de Calculatoare / Computer Networks (2026–2027)*, targeting applicable software rubric items (1–5, 7–9; 4.0/10.0 pts) while remaining usable on a home network. Rubric items 10–13 (own-team collaboration) are ignored (solo project), items 14–17 (cross-team collaboration) are out of scope, and items 18–21 (user manual, scientific paper/documentation, PowerPoint slides, and defense presentation) are tracked as mandatory non-software deliverables. No external data feed will be built for rubric item 8.

## Target Users & Anti-Personas
- source: docs/PRD.md §2
- Admin (1 account): Owner of the two Ubuntu home servers; creates, disables, and deletes standard user accounts, assigns compute caps, monitors server-level usage, shuts down physical servers, and receives outage alerts. Cannot deploy containers under the Admin account.
- Standard User: Friends and course-grading demo accounts who deploy and manage their own containers within an assigned compute cap, with no server administration access.
- Anti-persona / Not for: Commercial multi-tenant cloud customers, enterprise Kubernetes teams, users needing Wake-on-LAN, workloads requiring privileged mode/host networking/volumes, or multi-student/cross-team course projects.

## Core MVP Workflow (Happy Path)
- source: docs/PRD.md §3
- 1. Bootstrap & user setup: On startup, if no Admin exists, backend seeds one from environment secrets. Admin logs in, inspects capacity on both Ubuntu servers, creates a standard user account, and assigns a compute cap (`vCPU` and `MB` RAM).
- 2. Deploy: Standard user logs in, enters a public image (`ghcr.io` or public Docker registry), sets `vCPU`/`RAM` limits (defaults: `0.5 vCPU`, `512 MB`), optionally adds env vars and container port(s), and submits.
- 3. Cap check & auto-schedule: System verifies that running container limits plus requested limits fit within the user's cap, selects an eligible online server using allocated limits (after OS headroom), and starts the container with Docker `--cpus` and `--memory`. Docker assigns free host port(s).
- 4. Operate: User inspects live CPU/RAM usage, reads live logs (or buffered logs when stopped/crashed), and starts, stops, restarts, redeploys, or deletes containers. *(Could — build last, deferred)* User selects one HTTP port in Settings tab to expose a persistent `https://<random-string>.morannon.systems` URL.
- 5. Failure or cap reduction: A container crash leaves the container stopped (no auto-restart) and emails the owner once. Two minutes of missed heartbeats sends one unreachable email to Admin and affected users (no recovery email on reconnect). Lowering a cap below running limits emails a warning, waits 5 minutes, stops the most recently started container(s) until within cap, and sends a second email listing the stopped container(s).
- 6. Offline continuity, shutdown recovery & settings: If the dashboard loses connectivity to a server, running containers continue locally while the UI shows last-known stats, an **Offline** badge, and disabled actions. After an Admin-initiated shutdown and manual power-on, previously running containers auto-restart unless the owner was disabled or restarting would exceed their current compute cap. Users can update only their email address in Settings and end sessions via Log Off.

## System Overview & Topology
- source: docs/ARCHITECTURE.md §2
- Browser communicates over HTTPS to the ASP.NET Core backend running in Azure Container Apps (1 replica) serving REST endpoints, SPA static files, SignalR hubs, and background jobs.
- Backend connects to Neon Postgres, Brevo transactional email API, and (for deferred R18) Cloudflare API.
- On the home LAN, Agent 1 and Agent 2 manage local Docker daemons and open outbound WSS SignalR connections to the backend. No inbound ports are opened on the home router.

## Edge Cases & Failure Modes
- source: docs/PRD.md §5
- Neither server fits both limits (or both are offline): Reject deploy/start with an error distinguishing "no online server has enough free allocatable CPU and RAM after OS reserve" from "user compute cap exceeded."
- User lowers their running total within 5 minutes (R13): Cancel the pending auto-stop and do not send the second email.
- Invalid inputs: Reject `0`, negative, or non-numeric `vCPU`/`RAM` values, values exceeding a single server's total allocatable capacity, duplicate usernames, and empty or malformed email addresses in Settings (R2) or user creation (R3).
- Home internet drop vs. power loss: Both trigger R14 after 2 minutes of silence with *"server unreachable, containers may be stopped"*. On reconnect, the Offline badge clears and actual container states sync with no duplicate outage email and no recovery email.
- Auto-restart after Admin shutdown with intervening changes (R5): Only containers that were `Running` prior to shutdown are eligible. Containers belonging to disabled users stay stopped. Containers that would exceed their owner's lowered compute cap stay stopped rather than breaching the cap.
- Account disabled/deleted during active session: Session is invalidated and requests fail with an authorization error; disable stops running containers; delete removes containers and R18 routes before removing the account.
- Empty states: Zero-container user sees a deploy prompt; Admin view with zero containers shows both Ubuntu servers and OS reserve.
- Backend replica restart: State persists in Postgres; the single always-on replica reconnects to 15-second heartbeats inside the 2-minute R14 timeout.
- Redeploy removes R18 HTTP port: Public exposure auto-disables automatically and the UI reflects the disabled state.
- Masked env vars: Saved env var values are never rendered in plaintext in UI tables/forms or written to logs.

## Non-Goals (Out of Scope for v1)
- source: docs/PRD.md §7
- Container auto-migration / failover across servers during outages.
- Wake-on-LAN or remote server power-on.
- Private container registries or auth token storage.
- Privileged containers, host networking, and persistent volumes.
- Auto-restart on container crash (R15) and crash-alert cooldown/deduplication logic.
- "Server back online" recovery emails after R14 heartbeats resume.
- Self-service password change (only email is editable in Settings) and Admin-owned containers.
- Offline action queueing (actions stay disabled while offline).
- External Internet data feed (skipped for rubric item 8).
- Own-team (rubric 10–13) and cross-team (rubric 14–17) integrations.
- Billing, custom user-chosen domains, and manual server selection.

## Success Signals
- source: docs/PRD.md §8
- Working v1 deployed on Azure Container Apps (1 replica, free hosted Postgres, Brevo) connected to both Ubuntu servers by **January 5, 2027**, passing all `[Must]` requirements (R1–R17) end-to-end with Admin, friend, and demo accounts. R18 is optional and cut if behind schedule.
- Non-software defense gate: Deliverables 18–21 (user manual, documentation/scientific paper, PowerPoint, and defense presentation) are completed separately so the project is eligible for course grading.

## Assumptions & Open Questions
- source: docs/PRD.md §9
- 1. Both Ubuntu servers run `amd64`/x86_64 architecture.
- 2. R14 sends one alert per outage episode until heartbeats resume (and no recovery email afterward).
- 3. On R9 redeploy auto-disable of R18, the container's generated subdomain remains reserved on the container record until container deletion.
- 4. User email addresses are entered by Admin at creation and may be updated by the user in Settings (taking effect directly without a confirmation-link verification flow) solely for R13–R15 notifications.
- 5. If both servers have identical free allocatable RAM, R8 breaks ties deterministically (e.g., fixed server order).
- 6. If a user's cap was lowered while an Admin-shut-down server was offline (R5) and only a subset of their previously running containers fits on reconnect, containers restart oldest-started first and newer containers that would exceed the cap remain stopped (consistent with R13).
- 7. Live telemetry is displayed in Admin/User dashboards (R4, R11), while scheduling (R8) and cap enforcement (R12–R13) use allocated container limits.
- Open questions / Decisions needed: None remaining for v1.

## Glossary
- source: docs/PRD.md §10
- Compute Cap: Hard ceiling in `vCPU` and `MB` RAM set per Standard User by Admin, enforced against the sum of configured limits of that user's **running** containers.
- Allocated limit vs. live usage: *Allocated limits* are the `--cpus` and `--memory` caps set on deploy (used for scheduling and quota math); *live usage* is actual real-time CPU/RAM consumption displayed in monitoring views.
- Auto-scheduling: Selecting the online Ubuntu server that fits both requested `vCPU` and `RAM` (after reserving `0.5 vCPU` and `1024 MB` RAM for the OS) with the most free allocatable RAM.
- Pinned container: A container permanently bound to the server it was scheduled onto; never migrated across servers.
- Heartbeat / Unreachable server: 15-second agent ping; 2 minutes of silence triggers one *"server unreachable, containers may be stopped"* alert covering both power loss and internet outage (with no recovery email on reconnect).
- Offline mode: Condition where the cloud dashboard cannot reach one or both Ubuntu servers; running containers continue executing locally while the UI displays last-known stats, an Offline badge, and disabled actions.
- Container crash: Unexpected non-user-initiated container exit while the host server remains online; triggers no auto-restart and sends one email.
- Persistent subdomain (R18): Auto-generated `<random-string>.morannon.systems` URL bound to one container until that container is deleted.
- Non-software deliverables: Mandatory course artifacts outside the web app—rubric items 18 (user manual), 19 (documentation/scientific paper), 20 (PowerPoint), and 21 (defense presentation).

## Reference Build Order (14-Day Schedule)
- source: docs/ARCHITECTURE.md §13
- Days 1–2: Skeleton, auth, seeding, menu, deployed to Azure (R1, R2).
- Day 3: User management (R3 create, edit).
- Days 4–6: Agent connection, deploy, lifecycle (R7–R9).
- Days 7–8: Stats, logs, isolation (R4, R6, R10, R11).
- Days 9–10: Caps, disable/delete, offline, alerts (R3, R12–R16).
- Day 11: Admin shutdown and resume (R5).
- Days 12–13: UI states, end-to-end testing, fixes (R17).
- Day 14: R18 only if everything else passes and requested; otherwise buffer (R18).
- Note: Non-software deliverables (items 18–21) are not included in these days and must be scheduled separately.

## Resolved Ingest Decisions (R18 & Precedence)
- source: .planning/intel/decisions.md; .planning/ingest-manifest.yaml
- Precedence: `docs/PRD.md` (precedence `0`) overrides `docs/ARCHITECTURE.md` (precedence `1`).
- R18 (`cloudflared` / `morannon.systems`): Deferred until R1–R17 are complete and requested; managed exclusively via the Cloudflare API (no `ApplyTunnel` SignalR command on `/hubs/agent`).
