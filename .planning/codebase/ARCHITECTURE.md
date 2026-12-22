---
last_mapped_commit: 89bb8e61bd39e29e816a84018e760feae9c361ed
last_mapped_at: 2026-12-22
---
<!-- refreshed: 2026-12-22 -->
# Architecture

**Analysis Date:** 2026-12-22

## System Overview

Server Watch is structured as a minimal, single-solution distributed control plane with a cloud-hosted backend serving a static SPA and outbound-only host agents on two physical Ubuntu servers. The repository currently contains the working build/deployment skeleton (`ServerWatch.slnx`, `src/Server`, `src/Agent`, `src/Contracts`, `src/web`, `tests/Server.Tests`, `deploy`), while the full runtime architecture is specified in `docs/ARCHITECTURE.md` and `docs/PRD.md`.

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                     Browser / Operator Client                           │
│   React + Vite + TypeScript SPA (`src/web/src/App.tsx` → `wwwroot/`)    │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ HTTPS (REST API, Cookie Auth, /hubs/logs)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│              Control Plane Backend (Single Replica on ACA)              │
│                        `src/Server/Program.cs`                          │
├──────────────────┬──────────────────┬───────────────────────────────────┤
│  Static SPA Host │ Feature Slices   │ SignalR Hubs & Background Jobs    │
│ `wwwroot/`       │ `src/Server/     │ (Specified: `/hubs/agent`,        │
│ (Implemented)    │  Features/*`     │  `/hubs/logs`, R13/R14 timers)    │
└────────┬─────────┴────────┬─────────┴───────────────────┬───────────────┘
         │                  │                             ▲
         │                  │                             │ Outbound WSS
         ▼                  ▼                             │ (`/hubs/agent`)
┌──────────────────┐ ┌──────────────────┐   ┌─────────────┴───────────────┐
│  Shared Types    │ │ External Systems │   │    Ubuntu Host Agents (×2)  │
│ `src/Contracts/` │ │ (Specified)      │   │   `src/Agent/Worker.cs`     │
│ (Empty csproj)   │ │ - Neon Postgres  │   │   (systemd + Docker.DotNet) │
│                  │ │ - Brevo HTTP API │   │   - Local Docker Engine     │
│                  │ │ - Cloudflare API │   │   - Optional `cloudflared`  │
│                  │ │   (R18 deferred) │   │     (R18 deferred)          │
└──────────────────┘ └──────────────────┘   └─────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Control Plane Server (current) | Hosts compiled frontend static assets via `UseDefaultFiles()` and `UseStaticFiles()` | `src/Server/Program.cs` |
| Control Plane Feature Slices (placeholders) | Vertical-slice directories for `Alerts`, `Auth`, `Containers`, `Servers`, `Tunnels` (R18 deferred), and `Users` | `src/Server/Features/*/.gitkeep` |
| Host Agent (current) | Generic .NET Worker Service skeleton running a 1-second log loop; specified to connect outbound via SignalR and manage Docker via Docker.DotNet | `src/Agent/Program.cs`, `src/Agent/Worker.cs` |
| Shared Contracts | Class library referenced by both `Server` and `Agent` for shared DTOs and SignalR hub interfaces (currently empty) | `src/Contracts/Contracts.csproj` |
| Frontend SPA (current) | React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + shadcn/ui starter app compiled directly into `src/Server/wwwroot/` | `src/web/src/main.tsx`, `src/web/src/App.tsx`, `src/web/vite.config.ts` |
| Test Project | xUnit test suite referencing `src/Server/Server.csproj` (currently holds one placeholder test; specified to add Testcontainers PostgreSQL integration tests) | `tests/Server.Tests/Server.Tests.csproj`, `tests/Server.Tests/UnitTest1.cs` |
| Container Build | Multi-stage Docker build: compiles `src/web` with Node 26, copies static output into `src/Server/wwwroot`, publishes `Server.csproj` on .NET 10 | `deploy/Dockerfile` |
| Agent Deployment Scripts | Deferred placeholders for systemd unit and host installer script | `deploy/agent.service`, `deploy/install-agent.sh` |
| CI Pipeline | Runs frontend `npm ci` / `tsc --noEmit` / `npm run build`, .NET `restore` / `build` / `test`, and Docker build check | `.github/workflows/ci.yml` |

## Pattern Overview

**Overall:** Vertical-slice monolith backend + static single-origin SPA + outbound-connected worker agents.

**Key Characteristics:**
- **Single-origin deployment:** Vite compiles `src/web` directly into `src/Server/wwwroot/` (`build.outDir: "../Server/wwwroot"` in `src/web/vite.config.ts`), so ASP.NET Core serves both API and UI from one origin without CORS configuration.
- **Minimal project graph:** `ServerWatch.slnx` enforces exactly four .NET projects (`Server`, `Agent`, `Contracts`, `Server.Tests`). Per `AGENTS.md`, do not introduce extra projects or architectural layers (no Clean Architecture/MediatR/separate class-library layers).
- **Feature-sliced server layout:** `src/Server/Features/` organizes backend code by domain capability (`Auth`, `Users`, `Containers`, `Servers`, `Alerts`, `Tunnels`) rather than horizontal technical folders.
- **Contract sharing without runtime coupling:** `src/Server/Server.csproj` and `src/Agent/Agent.csproj` both reference `src/Contracts/Contracts.csproj`, keeping SignalR hub interfaces and DTOs in one place.
- **Outbound-only home-network topology (specified):** Agents on the home LAN initiate outbound WSS connections to `/hubs/agent` so no inbound router ports are opened.
- **In-memory hot state for Neon free-tier protection (specified):** Live heartbeats, container CPU/RAM telemetry, and outage/grace timers live in memory on the single backend replica; PostgreSQL is queried/updated only on state transitions and startup.
- **Explicit scaffold-vs-target boundary:** Runtime code in `src/Server/Program.cs`, `src/Agent/Worker.cs`, `src/Contracts/`, `src/web/src/App.tsx`, `tests/Server.Tests/UnitTest1.cs`, and `deploy/agent.service`/`deploy/install-agent.sh` is currently skeleton/placeholder code; `docs/ARCHITECTURE.md` and `docs/PRD.md` hold the locked design contract for unimplemented R1–R18 behavior.

## Layers

**Presentation Layer (`src/web`):**
- Purpose: Operator and standard-user dashboard UI built as static assets.
- Location: `src/web/src/`, compiled to `src/Server/wwwroot/` (gitignored).
- Contains: React 19 entry point (`src/web/src/main.tsx`), root component (`src/web/src/App.tsx`), Tailwind CSS v4 theme tokens (`src/web/src/index.css`), and class-name helper (`src/web/src/lib/utils.ts`).
- Depends on: `@base-ui/react`, `lucide-react`, `class-variance-authority`, `cn`, `shadcn`, `@fontsource-variable/geist`.
- Used by: Served statically by `src/Server/Program.cs`.

**Control Plane API & Host (`src/Server`):**
- Purpose: Serves the SPA, terminates HTTP/REST and SignalR connections, owns persistence, scheduling, admission checks, and alert timers.
- Location: `src/Server/Program.cs` and `src/Server/Features/{Alerts,Auth,Containers,Servers,Tunnels,Users}/`.
- Contains: Currently only minimal static-file middleware in `src/Server/Program.cs` and `.gitkeep` folders; specified to house REST endpoints, EF Core/Npgsql models and migrations, ASP.NET Data Protection key persistence, cookie auth middleware, `/hubs/agent`, `/hubs/logs`, `AdmissionService`, and background jobs.
- Depends on: `src/Contracts/Contracts.csproj` (via `ProjectReference` in `src/Server/Server.csproj`).
- Used by: Browser clients (HTTPS) and host agents (outbound WSS). Also referenced by `tests/Server.Tests/Server.Tests.csproj`.

**Shared Contracts (`src/Contracts`):**
- Purpose: Shared DTOs and SignalR hub interface definitions shared across the server/agent boundary.
- Location: `src/Contracts/`.
- Contains: Only `src/Contracts/Contracts.csproj` (`net10.0`, no source files yet).
- Depends on: Nothing (leaf project).
- Used by: `src/Server/Server.csproj` and `src/Agent/Agent.csproj`.

**Host Agent (`src/Agent`):**
- Purpose: Long-running .NET Worker Service deployed under `systemd` on each of the two Ubuntu home servers to manage local Docker containers and report telemetry.
- Location: `src/Agent/Program.cs`, `src/Agent/Worker.cs`.
- Contains: Generic Host bootstrap and a placeholder `BackgroundService` loop (`Worker`).
- Depends on: `Microsoft.Extensions.Hosting` (`10.0.12`) and `src/Contracts/Contracts.csproj`. Specified to add `Docker.DotNet` and SignalR client dependencies when implemented.
- Used by: Connects outbound to `src/Server` (specified `/hubs/agent`).

**Verification (`tests/Server.Tests`):**
- Purpose: Unit and integration tests for backend logic and authorization/isolation.
- Location: `tests/Server.Tests/`.
- Contains: `PlaceholderTests.Placeholder_passes` in `tests/Server.Tests/UnitTest1.cs`.
- Depends on: `xunit` (`2.9.3`), `Microsoft.NET.Test.Sdk` (`17.14.1`), `coverlet.collector` (`6.0.4`), and `src/Server/Server.csproj`. Specified to use Testcontainers PostgreSQL for integration tests.

## Data Flow

### Current Implemented Request Path (Static SPA Serving)

1. Build step runs `npm run build` in `src/web` (`tsc -b && vite build`), emitting bundled HTML/JS/CSS/fonts into `src/Server/wwwroot/` (`src/web/vite.config.ts:13-16`).
2. `dotnet run --project src/Server` (or `dotnet Server.dll` inside `deploy/Dockerfile`) initializes `WebApplication.CreateBuilder(args)` (`src/Server/Program.cs:1-2`).
3. Incoming HTTP requests pass through `app.UseDefaultFiles()` and `app.UseStaticFiles()` (`src/Server/Program.cs:4-5`), returning `src/Server/wwwroot/index.html` and static assets under `src/Server/wwwroot/assets/`.
4. Browser mounts `<App />` into `#root` (`src/web/src/main.tsx:6-10`).

### Specified Runtime Flows (`docs/ARCHITECTURE.md` & `docs/PRD.md`)

**Container Deploy / Lifecycle (R7–R9, R12, R16):**
1. Authenticated Standard User sends `POST /api/containers` (or start/stop/restart/delete/redeploy).
2. Backend validates input (registry restricted to `ghcr.io` or Docker Hub; `vCPU`/`RAM` > 0; no privileged mode/host network/volumes) and runs `AdmissionService` inside a Postgres transaction holding `pg_advisory_xact_lock`.
3. `AdmissionService` checks `userFree` against the user cap and `serverFree` against server total minus OS reserve (`500m` CPU, `1024 MB` RAM) minus `Pending` + `Running` limits. Deploy selects the eligible online server with the most free allocatable RAM (tie: lowest server id).
4. Record is inserted as `Pending` and backend invokes the agent over `/hubs/agent` (returning `409` if offline — no queuing).
5. Agent pulls image anonymously, creates/starts Docker container `mrn-{containerId}` with `NanoCpus`, `Memory` = `MemorySwap`, restart policy `no`, Docker-assigned host port(s), and log rotation (`max-size=10m`, `max-file=3`).
6. Agent reports `ContainerChanged` with new state and assigned host ports; on initial deploy failure, the backend deletes the `Pending` record and returns the error.

**Telemetry, Outage & Crash Handling (R4, R10, R11, R14, R15):**
1. Agent connects to `/hubs/agent` with a 256-bit API key (stored hashed) and sends `Hello` (boot id, host totals, container inventory).
2. Backend reconciles state: exited containers under the same `boot_id` transition to `Crashed` and queue one R15 email; exited containers under a new `boot_id` transition to `Stopped` with no crash email.
3. Agent sends `Heartbeat` every 15 seconds; backend keeps `last_seen` and live CPU/RAM metrics in memory (UI polls every 5 seconds).
4. Background timer checks `last_seen` every 15 seconds; after 2 minutes of silence on an `Active` server (and 2-minute startup grace window), sets `outage_alerted` and queues R14 emails to Admin and affected users. Reconnect clears the flag with no recovery email.
5. For live logs, browser joins `/hubs/logs`; backend checks ownership, instructs agent `StartLogStream`, relays batched `LogLines`, and invokes `StopLogStream` when the last viewer leaves. Stopped/crashed containers serve persisted `last_logs`.

**Cap Reduction (R13) & Admin Shutdown/Resume (R5):**
1. Lowering a user's cap below running limits sets `cap_enforce_at = now + 5 min` and queues a warning email. At deadline, backend stops newest-started containers until within cap and queues a report email (deferring offline-hosted targets until reconnect).
2. Admin shutdown marks server `ShuttingDown`, flags running containers `resume_after_boot`, and invokes `Shutdown` on the agent (suppressing R14 alerts). On reconnect with a new `boot_id`, backend sets `Active` and resumes eligible containers oldest-started first (skipping disabled owners or cap violations).

**State Management:**
- **Current:** React local component state (`useState`) in `src/web/src/App.tsx`; no backend database or shared state yet.
- **Specified:** PostgreSQL on Neon (tables: `users`, `servers`, `containers`, `container_env`, `container_ports`, `email_outbox`, `data_protection_keys`) for durable state; ASP.NET Core in-memory structures on the single replica for live heartbeats, stats, and timers; client polling every 5 seconds for state/metrics and SignalR `/hubs/logs` strictly for log streaming.

## Key Abstractions

**`Worker` (`src/Agent/Worker.cs`):**
- Purpose: Implemented `BackgroundService` host loop for the Ubuntu node agent.
- Examples: `src/Agent/Worker.cs`
- Pattern: Primary-constructor DI (`Worker(ILogger<Worker> logger)`) inheriting `Microsoft.Extensions.Hosting.BackgroundService`.

**Vertical Feature Slices (`src/Server/Features/`):**
- Purpose: Domain-scoped organization for server endpoints, DTO mapping, and services.
- Examples: `src/Server/Features/Alerts/`, `src/Server/Features/Auth/`, `src/Server/Features/Containers/`, `src/Server/Features/Servers/`, `src/Server/Features/Tunnels/`, `src/Server/Features/Users/` (currently `.gitkeep` placeholders).
- Pattern: Feature-folder modularity inside a single `Server` project.

**`cn` Style Utility (`src/web/src/lib/utils.ts`):**
- Purpose: Re-exports `cn` from the `cn` package for shadcn/ui class composition.
- Examples: `src/web/src/lib/utils.ts`
- Pattern: Thin re-export matching the `@/lib/utils` alias configured in `src/web/components.json` and `src/web/vite.config.ts`.

**Planned Core Services (`docs/ARCHITECTURE.md` — not yet implemented):**
- `AdmissionService`: Single transaction-guarded (`pg_advisory_xact_lock`) capacity and cap check shared by deploy, start, restart, redeploy, and auto-resume.
- SignalR Hubs (`/hubs/agent`, `/hubs/logs`): Typed hub interfaces intended to live in `src/Contracts/`.
- `email_outbox`: Transactional email queue backed by Postgres and dispatched via Brevo HTTP API.

## Entry Points

**Server Web Host:**
- Location: `src/Server/Program.cs`
- Triggers: `dotnet run --project src/Server` (local ports `http://localhost:5067`, `https://localhost:7126` per `src/Server/Properties/launchSettings.json`) or `ENTRYPOINT ["dotnet", "Server.dll"]` (`deploy/Dockerfile:22`).
- Responsibilities: Builds and runs the ASP.NET Core minimal web app; currently serves static files from `src/Server/wwwroot/`.

**Agent Worker Host:**
- Location: `src/Agent/Program.cs`
- Triggers: `dotnet run --project src/Agent` (planned: systemd service defined in `deploy/agent.service`).
- Responsibilities: Builds generic `Host`, registers `Worker` as a hosted service, and calls `host.Run()`.

**Frontend Browser Entry:**
- Location: `src/web/index.html` → `src/web/src/main.tsx` → `src/web/src/App.tsx`
- Triggers: Browser load of `/` served by `src/Server` (or `npm run dev` Vite dev server during local development).
- Responsibilities: Renders React root in `<StrictMode>` with Tailwind/Geist theme styles from `src/web/src/index.css`.

## Architectural Constraints

- **Single replica requirement:** Production Azure Container Apps deployment must run `min` = `max` = `1` replica in Single active revision mode (`AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`) so in-memory heartbeat tracking, 2-minute outage timers, and 5-minute R13 timers remain coherent without distributed locks/Redis.
- **No extra projects or layers:** `ServerWatch.slnx` must stay limited to `Server`, `Agent`, `Contracts`, and `Server.Tests`, alongside `src/web` and `deploy` (`AGENTS.md`).
- **Host OS resource reserve:** Every Ubuntu host reserves `0.5 vCPU` (`500` millicores) and `1024 MB` RAM before calculating allocatable container capacity (R4, R8). CPU is specified as integer millicores to prevent floating-point rounding bugs.
- **Container runtime security restrictions:** Never enable Docker privileged mode, host networking, or volumes/mounts. Restart policy must be `no` (never auto-restart crashed containers, R15).
- **No offline action queuing:** When an agent is disconnected, state-changing actions must be disabled in UI and return `409` from the API (R16).
- **No Wake-on-LAN or recovery emails:** R5 excludes Wake-on-LAN/remote power-on; R14 excludes "back online" recovery emails.
- **Data Protection key persistence:** When EF Core/Postgres is added, ASP.NET Data Protection keys must persist in PostgreSQL (`data_protection_keys`) so container env var encryption and session cookies survive backend redeploys.
- **Deferred scope:** R18 (`cloudflared` / `morannon.systems` / Cloudflare API) must remain deferred until R1–R17 are complete and explicitly requested.
- **Threading / concurrency:** Server relies on ASP.NET Core async request handling and background `HostedService` timers; concurrent admission checks must serialize via Postgres `pg_advisory_xact_lock`.
- **Global state (current):** None. **Global state (specified):** Single-replica in-memory store for `last_seen`, live CPU/RAM metrics, and pending timer state.
- **Circular imports:** None. Project dependency DAG is strictly `Server.Tests → Server → Contracts ← Agent`.
- **Neon compute budget:** Neon free tier allows 100 compute hours/month with 5-minute idle suspend; do not write 15-second heartbeats to Postgres.

## Anti-Patterns

### Bypassing `src/Server/wwwroot/` or Adding CORS for the Frontend

**What happens:** Pointing the frontend at a separate origin/build output (`dist/`) or configuring cross-origin deployment.
**Why it's wrong:** Violates the single-origin, single-container design and adds unnecessary CORS/cookie-sharing complexity (`SameSite=Strict` cookies break across origins).
**Do this instead:** Keep `build.outDir: "../Server/wwwroot"` in `src/web/vite.config.ts` and multi-stage copy in `deploy/Dockerfile:12`.

### Persisting Heartbeats or Polling DB Every Few Seconds

**What happens:** Writing 15-second agent heartbeats or polling Postgres directly for live dashboards.
**Why it's wrong:** Prevents Neon free-tier auto-suspend (5-minute idle threshold), burning ~180 CU-hours/month against a 100 CU-hour free quota (`docs/ARCHITECTURE.md` section 11).
**Do this instead:** Keep heartbeats, live metrics, and outage timers in memory on the single replica; write `last_seen_at` only on connect/disconnect and load pending work once at startup.

### Logging or Returning Environment-Variable Values or Request Payloads

**What happens:** Emitting container env vars, request bodies, or agent command payloads to application logs or API responses.
**Why it's wrong:** Violates R7 and R10 hard constraints in `AGENTS.md` and `docs/PRD.md`.
**Do this instead:** Store env values encrypted via ASP.NET Data Protection (`container_env.encrypted_value`), return only env var *keys* from the API, mask values in the UI, and never log bodies/command payloads.

### Using Floating-Point vCPU or Unsynchronized Capacity Checks

**What happens:** Computing quotas with `double`/`float` vCPU values or running admission check and `Pending` insert without a lock.
**Why it's wrong:** Causes rounding errors on limits (e.g., `0.1 + 0.2`) and allows parallel requests to double-book user caps or host capacity.
**Do this instead:** Represent CPU in integer millicores (`0.5 vCPU = 500`) and run check + reservation in one Postgres transaction with `pg_advisory_xact_lock` inside a single `AdmissionService`.

## Error Handling

**Strategy:** Currently minimal scaffold defaults (no custom middleware or error boundaries yet). Target strategy uses explicit HTTP status codes, non-leaking generic auth errors, and atomic rollback on deploy failure.

**Patterns (specified in `docs/ARCHITECTURE.md` & `docs/PRD.md`):**
- Return `403` when a Standard User accesses another user's container or resource (R6).
- Return `409` when an action targets a disconnected server (no queueing, R16).
- Return a generic error for invalid login credentials (R1).
- On initial deploy pull/start failure, delete the `Pending` container record and surface the error in the UI (R7).
- Distinguish "user compute cap exceeded" from "no online server has enough free allocatable CPU and RAM after OS reserve" (R8, R12).
- Never emit env var values or secret payloads in error logs or messages (R7, R10).

## Cross-Cutting Concerns

**Logging:**
- Current: Default ASP.NET Core / Hosting `Logging` configuration in `src/Server/appsettings.json` and `src/Agent/appsettings.json` (`Default: Information`; `Microsoft.AspNetCore: Warning` on Server, `Microsoft.Hosting.Lifetime: Information` on Agent). `Worker.cs` uses structured logging guarded by `logger.IsEnabled(LogLevel.Information)`.
- Target: Strict exclusion of request bodies, command payloads, and environment-variable values.

**Validation:**
- Current: TypeScript strict checks (`tsc --noEmit` / `tsc -b`) and `oxlint` for frontend; C# `<Nullable>enable</Nullable>` across all `.csproj` files.
- Target: Server-side validation of image registry (`ghcr.io` or Docker Hub), positive numeric `vCPU`/`RAM` within single-server allocatable capacity, email format (R2, R3), unique usernames, and rejection of privileged/volume/host-network flags.

**Authentication & Authorization:**
- Current: None wired in `src/Server/Program.cs`.
- Target: `HttpOnly`, `Secure`, `SameSite=Strict` cookie sessions with ASP.NET `PasswordHasher`, rate-limited login endpoint, per-request validation of `security_stamp` and `is_disabled`, strict `owner_id` query filtering on containers, Admin-only role gates on `/api/admin/*`, and hashed 256-bit API keys for `/hubs/agent`.

**Note on `docs/ARCHITECTURE.md` git status:** `docs/ARCHITECTURE.md` is currently untracked in the working tree while referenced by repo planning; commit status is outside architecture runtime concerns.

---

*Architecture analysis: 2026-12-22*
