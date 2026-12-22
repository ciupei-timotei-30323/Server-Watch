# ARCHITECTURE: Home Server Container Management Dashboard

Implements `PRD.md`. Target date: **January 5, 2027**. Guiding rule: the fewest moving parts that satisfy R1–R17.

## 1. Stack

| Part | Choice |
|---|---|
| Backend | ASP.NET Core (.NET 10), one project, one container |
| Frontend | React, Vite, TypeScript, shadcn/ui; built to static files served by the backend |
| Database | PostgreSQL on Neon, EF Core with Npgsql, migrations applied at startup |
| Agent | .NET Worker Service with Docker.DotNet, run by systemd on each server |
| Transport | SignalR (WebSocket), opened outbound by the agent |
| Auth | Cookie sessions, ASP.NET `PasswordHasher` |
| Email | Brevo transactional HTTP API |
| Tunnels (R18) | `cloudflared` systemd service on each server, Cloudflare API from the backend |

Serving the UI from the backend means one deployment, one origin and no CORS setup.

## 2. System overview

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| API
  subgraph ACA[Azure Container Apps, 1 replica]
    API[ASP.NET Core: REST, SPA, hubs, jobs]
  end
  API --> DB[(Neon Postgres)]
  API --> BR[Brevo]
  API --> CF[Cloudflare API]
  subgraph LAN[Home LAN]
    A1[Agent 1] --> D1[Docker]
    A2[Agent 2] --> D2[Docker]
  end
  A1 -->|outbound WSS| API
  A2 -->|outbound WSS| API
```

No inbound ports are opened on the home router.

## 3. Repository layout

```
/src
  /Server      API, hubs, background services, EF Core
    /Features  Auth, Users, Containers, Servers, Alerts, Tunnels
  /Agent       Worker service
  /Contracts   DTOs and hub interfaces shared by Server and Agent
  /web         React app
/tests/Server.Tests   xUnit, Testcontainers PostgreSQL
/deploy        Dockerfile, agent.service, install-agent.sh
```

## 4. Data model

| Table | Key fields |
|---|---|
| `users` | id, username (unique), email, password_hash, role, cpu_cap_millis, ram_cap_mb, is_disabled, security_stamp, cap_enforce_at |
| `servers` | id, name, agent_key_hash, total_cpu_millis, total_ram_mb, last_seen_at, boot_id, state (`Active`, `ShuttingDown`, `ShutDown`), outage_alerted, tunnel_id |
| `containers` | id, owner_id, server_id, image, cpu_millis, ram_mb, state, started_at, resume_after_boot, last_logs, subdomain (unique), exposed_port, is_exposed |
| `container_env` | container_id, key, encrypted_value |
| `container_ports` | container_id, container_port, host_port |
| `email_outbox` | id, to, subject, body, attempts, sent_at |
| `data_protection_keys` | managed by ASP.NET |

CPU is stored as integer millicores (0.5 vCPU = 500) to avoid rounding errors.

Env values are encrypted with ASP.NET Data Protection. Its keys **must be persisted in Postgres**, or a redeploy of the backend makes saved values and sessions unreadable. For this project the key ring is not separately encrypted, so database access means access to the secrets.

## 5. Container states

Stored: `Pending`, `Running`, `Stopped`, `Crashed`, `CapExceeded`. "Offline" is derived from the server's `last_seen_at` and shown as a badge over the stored state.

| From | Event | To |
|---|---|---|
| (new) | deploy accepted | Pending |
| Pending | agent reports start | Running |
| Pending | pull or start fails on first deploy | record deleted, error returned |
| Running | user stop, disable, host reboot | Stopped |
| Running | unrequested exit, same boot | Crashed |
| Running | R13 enforcement | CapExceeded |
| Stopped, Crashed, CapExceeded | start passes checks | Pending |

## 6. Capacity and cap rules

All admission checks live in one `AdmissionService`, used by deploy, start, restart, redeploy and auto-resume.

```
reserved   = containers in Pending or Running, excluding the one being changed
userFree   = user cap - sum(reserved for user)
serverFree = server total - (500m, 1024 MB) - sum(reserved on server)
```

- Deploy: check `userFree`, then pick the online server where both limits fit with the most free RAM. Tie: lowest server id.
- Start, restart, redeploy: check only the pinned server.
- Run check and reservation in one transaction holding `pg_advisory_xact_lock`, so parallel requests cannot double-book.
- `Pending` counts in addition to the PRD's "running", for the same reason.

## 7. Agent protocol

The agent connects to `/hubs/agent` with its per-server API key.

**Backend to agent:** `Deploy`, `Start`, `Stop`, `Restart`, `Delete`, `GetLogs`, `StartLogStream`, `StopLogStream`, `Shutdown`.

**Agent to backend:**

| Message | When | Content |
|---|---|---|
| `Hello` | on connect | boot id, host totals, container inventory |
| `Heartbeat` | every 15 s | live CPU/RAM for host and containers |
| `ContainerChanged` | Docker event | state, exit code, host ports, last 500 log lines on exit |
| `LogLines` | while streaming | batched lines |

Rules:

- Commands use SignalR client results with a timeout. Image pulls run in the background and report through `ContainerChanged`.
- Commands are idempotent. Docker containers are named `mrn-{containerId}`.
- No queue: if the agent is not connected, the API returns 409.
- `Hello` triggers reconciliation. Containers that exited under the **same** boot id become `Crashed` and send one R15 email. Under a **new** boot id they become `Stopped` with no crash email.
- Crash emails send only on the transition into `Crashed`, so replayed events don't duplicate them.

**Docker settings:** `NanoCpus` from the CPU limit, `Memory` and `MemorySwap` both set to the RAM limit, restart policy `no`, empty host port (Docker assigns it), no privileged mode, mounts or host network, log rotation `max-size=10m`, `max-file=3`.

Docker may assign a **different host port** after a restart, so the agent reports ports after every start.

## 8. Main flows

**Deploy.** Validate input (registry is `ghcr.io` or Docker Hub) → admit and insert `Pending` → send `Deploy` → agent pulls anonymously and starts → report `Running`. On failure, delete the record and show the error.

**Redeploy.** Pull the new image first. Only after it succeeds, remove the old container and create the new one. If the pull fails, the old container stays.

**Cap reduction (R13).** If the running total exceeds the new cap, set `cap_enforce_at = now + 5 min` and queue the warning email. At the deadline, recompute. If still over, stop the newest containers until within cap and send the report. If a target is on an offline server, enforce when it reconnects.

**Outage (R14).** A timer checks in-memory `last_seen` every 15 s. After 2 minutes of silence on an `Active` server, set `outage_alerted` and queue one admin email and one per affected user. Reconnect clears the flag without an email. After a backend restart, allow 2 minutes before alerting.

**Shutdown and resume (R5).** Set `ShuttingDown`, mark running containers `resume_after_boot`, send `Shutdown`. The agent stops them and runs `systemctl poweroff`. On the next `Hello` with a new boot id, set `Active` and resume oldest-started first, skipping disabled owners and anything failing admission.

**Disable and delete.** Disable changes the security stamp and blocks login at once, then stops containers (those on an offline server stop on reconnect). Delete is refused while any of the user's containers is on an offline server.

**Logs.** The browser joins `/hubs/logs` for one container. The backend checks ownership, asks the agent to stream, and stops when the last viewer leaves. For stopped or crashed containers it returns `last_logs`.

**Tunnels (R18).** One remotely managed tunnel per server. The backend rebuilds that tunnel's full ingress list (`hostname → http://localhost:{hostPort}`, then a 404 catch-all) and maintains one proxied CNAME per subdomain. Rebuild after every start, redeploy or toggle. Delete removes both.

## 9. API surface

| Method and path | Role |
|---|---|
| `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/me` | any |
| `PUT /api/me/email` | any |
| `GET, POST /api/admin/users`; `PATCH, DELETE /api/admin/users/{id}` | Admin |
| `GET /api/admin/servers`; `POST /api/admin/servers/{id}/shutdown` | Admin |
| `GET, POST /api/containers`; `GET, PUT, DELETE /api/containers/{id}` | User |
| `POST /api/containers/{id}/start`, `stop`, `restart` | User |
| `GET /api/containers/{id}/logs`; `PUT /api/containers/{id}/exposure` | User |

The UI polls state and stats every 5 s. Only logs are pushed.

## 10. Security

- Cookies are `HttpOnly`, `Secure`, `SameSite=Strict`. Security stamp and disabled flag are checked on each request.
- Container queries filter by `owner_id`. Another user's resource returns 403.
- Agent keys are random 256-bit values, stored hashed on the server.
- Never log request bodies or command payloads. The API returns env keys, never values.
- Rate limit the login endpoint.
- The agent runs as root (Docker and poweroff access). A compromised backend therefore controls both hosts.
- Users can run any public image on your LAN. Only invite people you trust.

## 11. Deployment and configuration

**Backend:** 0.25 vCPU, 0.5 GiB, `minReplicas = maxReplicas = 1`, external HTTPS ingress.

**Secrets:** `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_EMAIL`, `DATABASE_URL`, `BREVO_API_KEY`, `AGENT_KEY_1`, `AGENT_KEY_2`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_ZONE_ID`.

**Agent** (`/etc/morannon-agent.env`): `BACKEND_URL`, `AGENT_KEY`.

**Database usage:** Neon's free plan gives 100 compute hours per project per month and suspends after 5 idle minutes. An always-awake 0.25 CU database would use about 180. So heartbeats, live stats and timers stay **in memory**, and background jobs query the database only when something changes. Load pending work (`cap_enforce_at`, unsent email) once at startup. Persist `last_seen_at` only on connect and disconnect.

## 12. Testing

- Unit: admission, scheduler, R13 selection, resume ordering.
- Integration: authorization and isolation, reconciliation, with a fake agent and Testcontainers PostgreSQL.
- Manual on both servers: deploy, crash, unplug network, admin shutdown, power on.

## 13. Build order

| Days | Milestone | Requirements |
|---|---|---|
| 1–2 | Skeleton, auth, seeding, menu, **deployed to Azure** | R1, R2 |
| 3 | User management | R3 (create, edit) |
| 4–6 | Agent connection, deploy, lifecycle | R7–R9 |
| 7–8 | Stats, logs, isolation | R4, R6, R10, R11 |
| 9–10 | Caps, disable/delete, offline, alerts | R3, R12–R16 |
| 11 | Admin shutdown and resume | R5 |
| 12–13 | UI states, end-to-end testing, fixes | R17 |
| 14 | R18 only if everything else passes; otherwise buffer | R18 |

The non-software deliverables (items 18–21) are not included in these days. Schedule them separately.