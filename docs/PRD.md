# PRD: Home Server Container Management Dashboard

* **Status:** Draft (refinable by ARCHITECTURE.md)
* **One-liner:** A cloud-hosted web dashboard for a solo student admin and their invited friends/demo users to deploy, monitor, and manage containerized applications across two Ubuntu home servers with hard per-user compute caps and failure alerts.

## 1. Problem & Context

* **Problem:** Running and sharing applications across two separate physical Ubuntu home servers requires manual server-by-server administration, provides no built-in per-user isolation or hard resource quotas, and sends no alerts when a container crashes or a server becomes unreachable.
* **Current workaround:** `[TBD]` (Assumption: manual per-server management over the local network.)
* **Why now / Why build it:** Built as a solo university project for *Rețele de Calculatoare / Computer Networks (2026–2027)*, targeting applicable software rubric items (1–5, 7–9; 4.0/10.0 pts) while remaining usable on a home network. Rubric items 10–13 (own-team collaboration) are ignored (solo project), items 14–17 (cross-team collaboration) are out of scope, and items 18–21 (user manual, scientific paper/documentation, PowerPoint slides, and defense presentation) are tracked as mandatory non-software deliverables. No external data feed will be built for rubric item 8.



## 2. Target User

* **Primary user:**
* **Admin (1 account):** Owner of the two Ubuntu home servers; creates, disables, and deletes standard user accounts, assigns compute caps, monitors server-level usage, shuts down physical servers, and receives outage alerts. Cannot deploy containers under the Admin account.
* **Standard User:** Friends and course-grading demo accounts who deploy and manage their own containers within an assigned compute cap, with no server administration access.


* **Not for (anti-persona):** Commercial multi-tenant cloud customers, enterprise Kubernetes teams, users needing Wake-on-LAN, workloads requiring privileged mode/host networking/volumes, or multi-student/cross-team course projects.

## 3. Core Workflow (MVP Happy Path)

1. **Bootstrap & user setup:** On startup, if no Admin exists, the backend seeds one from environment secrets. Admin logs in, inspects capacity on both Ubuntu servers, creates a standard user account, and assigns a compute cap (`vCPU` and `MB` RAM).
2. **Deploy:** Standard user logs in, enters a public image (`ghcr.io` or public Docker registry), sets `vCPU`/`RAM` limits (defaults: `0.5 vCPU`, `512 MB`), optionally adds env vars and container port(s), and submits.
3. **Cap check & auto-schedule:** System verifies that running container limits plus the requested limits fit within the user's cap, selects an eligible online server using allocated limits (after OS headroom), and starts the container with Docker `--cpus` and `--memory`. Docker assigns free host port(s).
4. **Operate:** User inspects live CPU/RAM usage, reads live logs (or buffered logs when stopped/crashed), and starts, stops, restarts, redeploys, or deletes containers. *(Could — build last)* User selects one HTTP port in the container's Settings tab to expose a persistent `https://<random-string>.morannon.systems` URL.
5. **Failure or cap reduction:** A container crash leaves the container stopped (no auto-restart) and emails the owner once. Two minutes of missed heartbeats sends one unreachable email to Admin and affected users (no recovery email on reconnect). Lowering a cap below running limits emails a warning, waits 5 minutes, stops the most recently started container(s) until within cap, and sends a second email listing the stopped container(s).
6. **Offline continuity, shutdown recovery & settings:** If the dashboard loses connectivity to a server, running containers continue locally while the UI shows last-known stats, an **Offline** badge, and disabled actions. After an Admin-initiated shutdown and manual power-on, previously running containers auto-restart unless the owner was disabled or restarting would exceed their current compute cap. Users can update only their email address in Settings and end sessions via Log Off.

## 4. MVP Requirements

* **R1 [Must]:** As any user, I want to log in with a username and password, and as the system, I want to seed the initial Admin account securely, so that unauthorized visitors cannot access the dashboard.


* *Acceptance criteria:* Unauthenticated requests to non-login routes redirect to login; valid credentials start a role-scoped session (Admin or Standard User); invalid credentials return a generic error. On startup, if no Admin exists in Postgres, the backend creates one from `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_EMAIL` (Azure Container Apps secrets) with a hashed password.


* **R2 [Must]:** As any user, I want a navigation menu with Settings, Account Administration (Admin only), and Log Off.


* *Acceptance criteria:* Menu is reachable from all authenticated views; Settings and Log Off appear for all users; Account Administration is visible and accessible only to Admin; Settings displays read-only account details (username, role, and compute cap for Standard Users) and allows editing **only** the user's email address (rejecting empty or malformed emails; password change is not included); Log Off ends the session and returns to login.


* **R3 [Must]:** As an Admin, I want to create, update compute caps for, disable, and delete standard user accounts, so that I control access and resource quotas.
* *Acceptance criteria:* Account creation requires username, password, email, and compute cap (`vCPU` + `MB` RAM); Admin account itself cannot deploy containers; updating a cap immediately governs deploy/start checks and triggers R13 if lowered below running limits; disabling a user blocks login and stops all of their running containers; deleting removes all of their containers (and any R18 tunnel routes) before deleting the account.


* **R4 [Must]:** As an Admin, I want to view CPU and RAM consumption for both Ubuntu servers broken down by user and by container, so that I can inspect hardware load and allocation.
* *Acceptance criteria:* Admin view shows both servers with online/offline status, live (or last-known) CPU/RAM usage, allocated limit totals against allocatable capacity (after `0.5 vCPU` and `1024 MB` OS reserve), and a per-user/per-container breakdown of live usage and assigned limits.


* **R5 [Must]:** As an Admin, I want to stop/shut down either Ubuntu server from the dashboard and have eligible previously running containers auto-restart when it powers back on, so that power-off does not require SSH or manual container restarts.
* *Acceptance criteria:* Shutdown requires explicit confirmation, sets server state to shutting-down/offline, suppresses R14 alerts, and provides no Wake-on-LAN or remote power-on control. When a shut-down server is manually powered back on and reconnects, containers that were `Running` prior to shutdown auto-restart, **except** containers owned by a user who is currently disabled or containers whose restart would exceed their owner's current compute cap (containers explicitly stopped beforehand stay stopped).


* **R6 [Must]:** As a Standard User, I want zero visibility into other users' resources and server-wide metrics, so that workloads remain isolated.
* *Acceptance criteria:* Standard users cannot view, search, inspect, or control another user's containers, logs, or metrics, nor view aggregate server CPU/RAM metrics; direct URL/API access to another user's resource returns an authorization error.


* **R7 [Must]:** As a Standard User, I want to deploy containers from public `ghcr.io` or public Docker registry images with resource limits, optional env vars, and container ports, so that I can run applications within hard bounds.
* *Acceptance criteria:* Deploy form accepts image reference, `vCPU` limit (default `0.5 vCPU`), `RAM` limit (default `512 MB`), optional env var key-value pairs, and optional container port(s) only (Docker assigns free host ports); Docker enforces `--cpus` and `--memory`; privileged mode, host networking, and volumes are excluded; env var values are masked in the UI and never written to logs; invalid/private images return an error without creating a container record.


* **R8 [Must]:** As a Standard User, I want the system to auto-schedule my container onto an eligible Ubuntu server based on allocated limits, so that placement is deterministic and requires no server selection.
* *Acceptance criteria:* No server picker appears in the deploy form. Each server's free allocatable capacity equals total server capacity minus OS reserve (`0.5 vCPU`, `1024 MB` RAM) minus the sum of configured limits of **running** containers on that server (not live host free memory). The scheduler filters to online servers that can fit **both** requested `vCPU` and `RAM`: if only one fits, deploy there; if both fit, pick the one with more free allocatable RAM; reject only if neither online server fits both limits. Deployed containers remain pinned to their assigned server.


* **R9 [Must]:** As a Standard User, I want to start, stop, restart, delete, and redeploy my containers, so that I can control their full lifecycle.
* *Acceptance criteria:* Actions update container state on host and UI; Delete removes the container and releases its host port and R18 subdomain (if any); Redeploy updates image/config/limits/env vars/ports (leaving a masked env var field unchanged keeps its existing value, typing replaces it, removing deletes it); if Redeploy removes the HTTP port selected for R18, R18 exposure auto-disables; UI displays Docker's assigned host port(s); crashed containers do not auto-restart.


* **R10 [Must]:** As a Standard User, I want live logs for running containers and the last buffered logs for stopped or crashed containers, so that I can diagnose startup and runtime issues.
* *Acceptance criteria:* Opening logs for a running container streams new lines without page refresh; opening logs for a stopped or crashed container displays an inactive-stream notice together with the last buffered Docker logs; env var values are never emitted in platform or agent logs.


* **R11 [Must]:** As a Standard User, I want to view live CPU/RAM usage for each of my containers alongside my allocated running-limit total and compute cap, so that I know how much quota remains.
* *Acceptance criteria:* UI displays per-container live (or last-known) CPU/RAM usage, per-container assigned limits, sum of limits for currently **running** containers, and remaining `vCPU`/`MB` RAM headroom under the user's cap.


* **R12 [Must]:** As a Standard User, I want the system to block deploying or starting any container whose limits would exceed my compute cap, so that my cap acts as a hard block.
* *Acceptance criteria:* On deploy or start, if `(sum of limits of running containers) + (requested container limits)` exceeds `user cap` for either `vCPU` or `MB` RAM, the action is blocked with an error stating insufficient compute remains on the user's compute plan. Stopped containers do not count toward the cap.


* **R13 [Must]:** As a Standard User, I want a 5-minute warning email and a follow-up stop-report email when the Admin lowers my compute cap below my running total, so that I can stop containers manually or see which ones were stopped automatically.
* *Acceptance criteria:* Because Docker `--cpus` and `--memory` prevent runtime spikes past container limits, cap breach occurs only when Admin lowers a cap below the user's running-limit sum. Lowering triggers an immediate warning email (email 1). If running limits still exceed the new cap after 5 minutes, the system stops the most recently started running container(s) until total running limits fit within the cap and sends a second email (email 2) listing each stopped container, the new cap, and the reason. No second email is sent if the user brings usage within cap before the timer expires.


* **R14 [Must]:** As an Admin and affected Standard User, I want one email notification if a server becomes unreachable unexpectedly, so that outages are flagged promptly.
* *Acceptance criteria:* Agents send a heartbeat every 15 seconds. Two minutes without a heartbeat (excluding Admin-initiated shutdown via R5) sends one email to Admin (naming the server and affected users/containers) and one email to each affected user (naming their containers on that server). Message wording states *"server unreachable, containers may be stopped"*. Containers stay pinned to that server (no auto-migration). No "server back online" recovery email is sent when heartbeats resume.


* **R15 [Must]:** As a Standard User, I want one email notification when one of my containers crashes on its own, so that I can inspect its buffered logs.
* *Acceptance criteria:* Any unexpected non-user-initiated container exit while its host server remains online leaves the container stopped (no auto-restart) and sends one email to the owning user without cooldown/deduplication logic.


* **R16 [Must]:** As a user, I want running containers to continue running locally if the cloud dashboard disconnects, while the UI reflects offline state explicitly, so that dashboard outages do not kill workloads.


* *Acceptance criteria:* Disconnecting Azure Container Apps from the home network leaves running containers operational on the Ubuntu servers; UI displays last-known stats, an **Offline** badge, and disables all state-changing actions for unreachable servers with no action queue.


* **R17 [Must]:** As an evaluator or user, I want every workflow, state, and error handled inside the web UI with zero CLI steps, so that the project satisfies course product criteria.


* *Acceptance criteria:* All container states (`Pending`, `Running`, `Stopped`, `Crashed`, `Cap Exceeded`, `Offline` host), form validation errors, and empty states render explicitly in the UI; no CLI usage is needed for standard or admin tasks.


* **R18 [Could — build last; cut if behind]:** As a Standard User, I want to optionally expose any owned container at a persistent `https://<random-string>.morannon.systems` URL via Cloudflare Tunnel, so that external visitors can reach my HTTP service without port forwarding.
* *Acceptance criteria:* Container Settings tab lets the user pick one HTTP container port and toggle public access; system assigns one unique subdomain under `morannon.systems` per container backed by one Cloudflare Tunnel per Ubuntu server; subdomain stays identical across stop, start, restart, and redeploy (and remains reserved if auto-disabled by R9), and is released only when the container is deleted.



## 5. Edge Cases & Failure Modes

* **Neither server fits both limits (or both are offline):** Reject deploy/start with an error distinguishing "no online server has enough free allocatable CPU and RAM after OS reserve" from "user compute cap exceeded."
* **User lowers their running total within 5 minutes (R13):** Cancel the pending auto-stop and do not send the second email.
* **Invalid inputs:** Reject `0`, negative, or non-numeric `vCPU`/`RAM` values, values exceeding a single server's total allocatable capacity, duplicate usernames, and empty or malformed email addresses in Settings (R2) or user creation (R3).
* **Home internet drop vs. power loss:** Both trigger R14 after 2 minutes of silence with *"server unreachable, containers may be stopped"*. On reconnect, the Offline badge clears and actual container states sync with no duplicate outage email and no recovery email.
* **Auto-restart after Admin shutdown with intervening changes (R5):** Only containers that were `Running` prior to shutdown are eligible. Containers belonging to disabled users stay stopped. Containers that would exceed their owner's lowered compute cap stay stopped rather than breaching the cap.
* **Account disabled/deleted during active session:** Session is invalidated and requests fail with an authorization error; disable stops running containers; delete removes containers and R18 routes before removing the account.
* **Empty states:** Zero-container user sees a deploy prompt; Admin view with zero containers shows both Ubuntu servers and OS reserve.
* **Backend replica restart:** State persists in Postgres; the single always-on replica reconnects to 15-second heartbeats inside the 2-minute R14 timeout.
* **Redeploy removes R18 HTTP port:** Public exposure auto-disables automatically and the UI reflects the disabled state.
* **Masked env vars:** Saved env var values are never rendered in plaintext in UI tables/forms or written to logs.

## 6. Constraints & Non-Functional Requirements

* **Hosting & replicas:** Azure Container Apps running **exactly 1 backend replica** (scale-to-zero disabled so 15-second heartbeat tracking and 2-minute outage timers stay live).
* **Database & email:** Free hosted PostgreSQL (e.g., Neon); Brevo for transactional emails.
* **Budget:** `$100` ceiling.
* **Target / defense date:** **January 5, 2027** (confirmed).
* **Hardware & OS (same LAN):** 2 physical Ubuntu Server machines (assumed `amd64`), each reserving `0.5 vCPU` and `1024 MB` (`1 GB`) RAM for the host OS.
* **Auth & isolation:** Password-protected access; Admin seeded via `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_EMAIL` stored as Container Apps secrets (password hashed on creation); strict per-user isolation (R6); Settings allows editing only the account email address (no password change); Admin cannot deploy containers.
* **Container runtime & security:** Public `ghcr.io` and public Docker registry images only; Docker `--cpus` and `--memory` limits; container ports only (Docker assigns free host ports); no privileged mode, host networking, or volumes; env var values masked in UI and never logged.
* **Connectivity & timing:** Internet connectivity between Azure Container Apps and home servers; offline continuity on LAN with disabled UI actions and no queue; 15-second heartbeats; 2-minute unreachable timeout (R14); 5-minute cap-reduction grace window (R13).
* **Power management:** No Wake-on-LAN or remote power-on.
* **Tunnels (R18 `[Could]`):** `morannon.systems` domain with one Cloudflare Tunnel per Ubuntu server.
* **Unstated stack choices:** Languages, web frameworks, agent transport protocol, and logging library are not locked by this PRD.



## 7. Non-Goals (Out of Scope for v1)

* **Container auto-migration / failover** across servers during outages.
* **Wake-on-LAN or remote server power-on.**
* **Private container registries** or auth token storage.
* **Privileged containers, host networking, and persistent volumes.**
* **Auto-restart on container crash (R15)** and **crash-alert cooldown/deduplication logic.**
* **"Server back online" recovery emails** after R14 heartbeats resume.
* **Self-service password change** (only email is editable in Settings) and **Admin-owned containers.**
* **Offline action queueing** (actions stay disabled while offline).
* **External Internet data feed** (skipped for rubric item 8).
* **Own-team (rubric 10–13) and cross-team (rubric 14–17) integrations.**
* **Billing, custom user-chosen domains, and manual server selection**.



## 8. Success Signal

* Working v1 deployed on Azure Container Apps (1 replica, free hosted Postgres, Brevo) connected to both Ubuntu servers by **January 5, 2027**, passing all `[Must]` requirements (R1–R17) end-to-end with Admin, friend, and demo accounts. R18 is optional and cut if behind schedule.
* *(Non-software defense gate)* Deliverables 18–21 (user manual, documentation/scientific paper, PowerPoint, and defense presentation) are completed separately so the project is eligible for course grading.



## 9. Assumptions & Open Questions

* **Assumptions made:**
1. Both Ubuntu servers run `amd64`/x86_64 architecture.
2. R14 sends one alert per outage episode until heartbeats resume (and no recovery email afterward).
3. On R9 redeploy auto-disable of R18, the container's generated subdomain remains reserved on the container record until container deletion.
4. User email addresses are entered by Admin at creation and may be updated by the user in Settings (taking effect directly without a confirmation-link verification flow) solely for R13–R15 notifications.
5. If both servers have identical free allocatable RAM, R8 breaks ties deterministically (e.g., fixed server order).
6. If a user's cap was lowered while an Admin-shut-down server was offline (R5) and only a subset of their previously running containers fits on reconnect, containers restart oldest-started first and newer containers that would exceed the cap remain stopped (consistent with R13).
7. Live telemetry is displayed in Admin/User dashboards (R4, R11), while scheduling (R8) and cap enforcement (R12–R13) use allocated container limits.


* **Open questions / Decisions needed:** None remaining for v1.

## 10. Glossary

* **Compute Cap:** Hard ceiling in `vCPU` and `MB` RAM set per Standard User by Admin, enforced against the sum of configured limits of that user's **running** containers.
* **Allocated limit vs. live usage:** *Allocated limits* are the `--cpus` and `--memory` caps set on deploy (used for scheduling and quota math); *live usage* is actual real-time CPU/RAM consumption displayed in monitoring views.
* **Auto-scheduling:** Selecting the online Ubuntu server that fits both requested `vCPU` and `RAM` (after reserving `0.5 vCPU` and `1024 MB` RAM for the OS) with the most free allocatable RAM.
* **Pinned container:** A container permanently bound to the server it was scheduled onto; never migrated across servers.
* **Heartbeat / Unreachable server:** 15-second agent ping; 2 minutes of silence triggers one *"server unreachable, containers may be stopped"* alert covering both power loss and internet outage (with no recovery email on reconnect).
* **Offline mode:** Condition where the cloud dashboard cannot reach one or both Ubuntu servers; running containers continue executing locally while the UI displays last-known stats, an Offline badge, and disabled actions.
* **Container crash:** Unexpected non-user-initiated container exit while the host server remains online; triggers no auto-restart and sends one email.
* **Persistent subdomain (R18):** Auto-generated `<random-string>.morannon.systems` URL bound to one container until that container is deleted.
* **Non-software deliverables:** Mandatory course artifacts outside the web app—rubric items 18 (user manual), 19 (documentation/scientific paper), 20 (PowerPoint), and 21 (defense presentation).