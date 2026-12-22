---
last_mapped_commit: 89bb8e61bd39e29e816a84018e760feae9c361ed
last_mapped_at: 2026-12-22
---
# Codebase Concerns

**Analysis Date:** 2026-12-22

## Tech Debt

**Unimplemented Scaffold vs. Tight Defense Deadline:**
- Issue: The repository is currently an empty skeleton with zero PRD requirements (R1–R18) implemented, while `docs/PRD.md` sets the confirmed target/defense date at **January 5, 2027** (14 days from 2026-12-22), leaving zero schedule buffer against the 14-day build order in `docs/ARCHITECTURE.md`. Non-software deliverables (items 18–21) are also outside that schedule.
- Files: `src/Server/Program.cs`, `src/Agent/Worker.cs`, `src/Contracts/Contracts.csproj`, `src/Server/Features/`, `src/web/src/App.tsx`, `docs/PRD.md`, `docs/ARCHITECTURE.md`
- Impact: Any debugging delay, Azure/Neon provisioning snag, or hardware testing issue threatens R1–R17 completion and forces immediate deferral/cut of R18.
- Fix approach: Execute milestones strictly in the order defined in `docs/ARCHITECTURE.md` section 13 (deploying R1–R2 to Azure Container Apps first) and keep R18 deferred until R1–R17 pass end-to-end.

**Untracked Architecture Doc & Duplicated Agent Rules:**
- Issue: `docs/ARCHITECTURE.md` is untracked in git (`git status --short` reports `?? docs/ARCHITECTURE.md`), and `AGENTS.md` and `.github/copilot-instructions.md` are byte-for-byte duplicate copies (11 lines each).
- Files: `docs/ARCHITECTURE.md`, `AGENTS.md`, `.github/copilot-instructions.md`
- Impact: Contributors and CI/review tools lack committed architectural specs (data model, API surface, SignalR protocol). Updating rules in only one of `AGENTS.md` or `.github/copilot-instructions.md` will silently drift constraints.
- Fix approach: Commit `docs/ARCHITECTURE.md` after review, and either keep one canonical rules file referenced by the other or verify both stay identical in review.

**Line-Ending, Encoding, and Formatting Drift vs. `.editorconfig`:**
- Issue: `.editorconfig` specifies `charset = utf-8`, `end_of_line = lf`, `insert_final_newline = true`, and `indent_size = 2`, but multiple tracked files violate it:
  - CRLF line endings: `src/Server/Program.cs`, `src/Server/appsettings.json`, `src/Server/appsettings.Development.json`, `src/Server/Properties/launchSettings.json`, `src/Agent/Program.cs`, `src/Agent/Worker.cs`, `src/Agent/appsettings.json`, `src/Agent/appsettings.Development.json`, `src/Agent/Properties/launchSettings.json`.
  - Mixed CRLF/LF endings: `src/Server/Server.csproj`, `src/Agent/Agent.csproj`.
  - UTF-8 BOM: `src/Contracts/Contracts.csproj`, `tests/Server.Tests/Server.Tests.csproj`.
  - Missing final newline: `tests/Server.Tests/Server.Tests.csproj`, `src/web/src/index.css`, `src/web/src/lib/utils.ts`, `docs/PRD.md`, `docs/ARCHITECTURE.md`.
  - No `.gitattributes` exists to enforce LF normalization on checkout/commit.
- Files: `.editorconfig`, `src/Server/Program.cs`, `src/Server/Server.csproj`, `src/Agent/Program.cs`, `src/Agent/Worker.cs`, `src/Agent/Agent.csproj`, `src/Contracts/Contracts.csproj`, `tests/Server.Tests/Server.Tests.csproj`, `src/web/src/index.css`, `src/web/src/lib/utils.ts`
- Impact: Noisy git diffs across editors/OSes and inconsistent formatting when editing scaffolded `.NET` files.
- Fix approach: Add a root `.gitattributes` (`* text=auto eol=lf`), normalize existing files to LF without BOM and with trailing newlines, and avoid 4-space vs. 2-space drift via `dotnet format`.

**Unmodified Template Boilerplate & Placeholder Files:**
- Issue: Starter files remain across all layers:
  - `src/Server/Features/{Alerts,Auth,Containers,Servers,Tunnels,Users}/.gitkeep` (empty vertical-slice directories).
  - `src/Agent/Worker.cs` logs `"Worker running at: {time}"` every second.
  - `src/web/src/App.tsx`, `src/web/src/App.css`, `src/web/index.html` (`<title>web</title>`), `src/web/README.md`, and `src/web/src/assets/{hero.png,react.svg,vite.svg}` are unmodified Vite template files.
  - `src/web/src/lib/utils.ts` (`export { cn } from "cn"`) is unused.
  - `deploy/agent.service` and `deploy/install-agent.sh` are 1-line placeholder comments.
- Files: `src/Agent/Worker.cs`, `src/Server/Features/`, `src/web/src/App.tsx`, `src/web/src/App.css`, `src/web/index.html`, `src/web/README.md`, `src/web/src/assets/`, `src/web/src/lib/utils.ts`, `deploy/agent.service`, `deploy/install-agent.sh`
- Impact: Dead code, misleading `<title>`, unused assets bundled into `src/Server/wwwroot`, and no deployable systemd unit or installer for Ubuntu hosts.
- Fix approach: Replace starter assets and `src/web/index.html` title during R1–R2 UI implementation; author `deploy/agent.service` and `deploy/install-agent.sh` when integrating the Agent.

**Missing Dev-Server Proxy & Centralized .NET Build Props:**
- Issue: `src/web/vite.config.ts` defines no `server.proxy` rules for `/api` or `/hubs` to reach `src/Server` (`http://localhost:5067` / `https://localhost:7126` in `src/Server/Properties/launchSettings.json`). There is also no `Directory.Build.props` or `Directory.Packages.props`, and no `<TreatWarningsAsErrors>` across the four `.csproj` files.
- Files: `src/web/vite.config.ts`, `src/Server/Properties/launchSettings.json`, `src/Server/Server.csproj`, `src/Agent/Agent.csproj`, `src/Contracts/Contracts.csproj`, `tests/Server.Tests/Server.Tests.csproj`
- Impact: `npm run dev` cannot call backend endpoints same-origin once `SameSite=Strict` cookies and SignalR hubs are added; analyzer/nullable warnings can accumulate silently across projects.
- Fix approach: Add a `/api` and `/hubs` (with `ws: true`) Vite dev proxy pointing to `src/Server`, and consider `Directory.Build.props` if package/compiler drift appears once dependencies are added.

**CI Coverage Gaps (Linting, Formatting, Explicit TypeScript Strictness):**
- Issue: `.github/workflows/ci.yml` does not run `npm run lint` (`oxlint`), `dotnet format --verify-no-changes`, or `shellcheck` on `deploy/install-agent.sh`. In addition, `src/web/tsconfig.app.json` and `src/web/tsconfig.node.json` omit explicit `"strict": true` (relying on TypeScript 7 compiler defaults).
- Files: `.github/workflows/ci.yml`, `src/web/package.json`, `src/web/.oxlintrc.json`, `src/web/tsconfig.app.json`, `src/web/tsconfig.node.json`
- Impact: React hooks violations (`react/rules-of-hooks` in `src/web/.oxlintrc.json`) and formatting regressions can merge green without CI feedback.
- Fix approach: Add `npm run lint` to `.github/workflows/ci.yml`, fix the no-op typecheck command (see Known Bugs), and explicitly declare `"strict": true` in `src/web/tsconfig.app.json` and `src/web/tsconfig.node.json`.

**Minor Spec Discrepancies Between `docs/PRD.md` and `docs/ARCHITECTURE.md`:**
- Issue:
  - `docs/PRD.md` (R8, R12) sums limits of **running** containers only; `docs/ARCHITECTURE.md` section 6 also counts **`Pending`** containers in `reserved` to prevent concurrent double-booking.
  - `docs/PRD.md` (R15) prohibits crash-alert cooldown/deduplication; `docs/ARCHITECTURE.md` section 7 sends crash email only on the transition into `Crashed` to prevent replayed SignalR `Hello` events from duplicating alerts for the same exit.
  - `docs/PRD.md` (R17) writes state label `Cap Exceeded`; `docs/ARCHITECTURE.md` section 5 stores enum `CapExceeded`.
- Files: `docs/PRD.md`, `docs/ARCHITECTURE.md`
- Impact: Implementers may write mismatched UI labels, admission math, or crash-notification assertions.
- Fix approach: Treat `Pending` reservation and transition-only crash emission as intentional race/replay guards (documenting both clearly in UI copy and tests), and map `CapExceeded` → `"Cap Exceeded"` in frontend display helpers.

## Known Bugs

**No-Op Frontend Typecheck Step in CI:**
- Symptoms: The `Typecheck frontend` step in `.github/workflows/ci.yml` always exits `0` without checking any TypeScript files.
- Files: `.github/workflows/ci.yml` (lines 27–29), `src/web/tsconfig.json` (lines 1–12)
- Trigger: Running `npx tsc --noEmit` in `src/web` against the solution-style `tsconfig.json` (`"files": []` with project `"references"`). Verified locally: `npx tsc --noEmit --listFiles` outputs zero files.
- Workaround: `npm run build` executes `tsc -b && vite build`, which does invoke project-reference typechecking. Fix by changing `.github/workflows/ci.yml` to `npx tsc -b --noEmit` (or reusing `src/web/package.json` `typecheck` script updated to `tsc -b --noEmit`).

**Missing SPA Fallback Routing in Server:**
- Symptoms: Direct navigation or browser refresh on client-side routes (e.g., `/login`, `/settings`, `/admin/users`, `/containers/{id}`) will return HTTP 404.
- Files: `src/Server/Program.cs` (lines 1–7)
- Trigger: Any GET request whose path does not match a static file inside `src/Server/wwwroot`.
- Workaround: None yet. Add `app.MapFallbackToFile("index.html");` after API and SignalR hub mappings (and ensure unknown `/api/*` paths still return 404 JSON rather than `index.html`).

**Undefined CSS Custom Properties in Starter Stylesheet:**
- Symptoms: Styles in `src/web/src/App.css` reference `--accent-bg`, `--accent-border`, `--text-h`, `--social-bg`, and `--shadow`, none of which are defined in `src/web/src/index.css`.
- Files: `src/web/src/App.css`, `src/web/src/index.css`
- Trigger: Rendering `src/web/src/App.tsx` with the shadcn/Tailwind v4 theme tokens in `src/web/src/index.css`.
- Workaround: Delete `src/web/src/App.css` when replacing starter UI in `src/web/src/App.tsx`.

**External Anchor Tags Missing `rel="noopener noreferrer"`:**
- Symptoms: Six `<a target="_blank">` links in the starter UI omit `rel="noopener noreferrer"`.
- Files: `src/web/src/App.tsx` (lines 42, 48, 63, 74, 85, 96)
- Trigger: Clicking outbound Vite/React/social links in starter page.
- Workaround: Remove when replacing `src/web/src/App.tsx` with the dashboard UI.

## Security Considerations

**Production Container Runs as `root` Without Health Check:**
- Risk: `deploy/Dockerfile` runtime stage uses `mcr.microsoft.com/dotnet/aspnet:10.0` without switching to a non-root user (`USER $APP_UID` / `USER app`), without `EXPOSE`, and without a `HEALTHCHECK`. Compromise of the ASP.NET Core process gives root inside the container.
- Files: `deploy/Dockerfile` (lines 19–22)
- Current mitigation: None.
- Recommendations: Set `USER $APP_UID` (or `USER app`), configure explicit `EXPOSE 8080`, add a lightweight `/healthz` endpoint (that does **not** wake Neon Postgres on every probe), and configure Azure Container Apps probes accordingly.

**Unencrypted ASP.NET Data Protection Key Ring in Postgres (Planned Design):**
- Risk: `docs/ARCHITECTURE.md` section 4 specifies persisting `data_protection_keys` in Neon Postgres **without** encrypting the key ring at rest via a separate master key/KMS. Read access to the database exposes both cookie-session signing/encryption keys (session forgery) and all `container_env.encrypted_value` secrets (R7/R10).
- Files: `docs/ARCHITECTURE.md` (section 4)
- Current mitigation: Documented as an accepted tradeoff for the solo university project; Neon uses TLS in transit and platform storage encryption.
- Recommendations: Explicitly limit DB credentials to the single ACA secret, restrict Neon access controls, and consider encrypting the key ring with a separate runtime secret (or Azure Key Vault) if moving beyond course-demo scope.

**Root-Privileged Agent & High Backend Blast Radius (Planned Design):**
- Risk: `docs/ARCHITECTURE.md` section 10 notes the Agent will run as `root` (required for the Docker socket and `systemctl poweroff`). Compromise of the cloud backend or either `AGENT_KEY_*` grants full root control over both Ubuntu home servers. In addition, invited users can deploy any public `ghcr.io`/Docker Hub image with outbound LAN/internet access.
- Files: `docs/ARCHITECTURE.md` (sections 7, 10, 11), `docs/PRD.md` (section 6)
- Current mitigation: Random 256-bit agent API keys stored hashed on the server; outbound-only SignalR WSS (no open router ports); strict Docker flags (`no privileged`, `no host network`, `no volumes`, `--cpus`, `--memory`, `MemorySwap`, `restart: no`); trusted invited users only.
- Recommendations: Keep `/etc/morannon-agent.env` owned by `root:root` with `0600` permissions, validate Docker creation parameters strictly on the **Agent** side too (defense in depth — reject privileged/mounts/host-net even if the backend sends malformed payloads), and isolate container egress on the home LAN (e.g., VLAN/firewall blocking router/LAN management IPs).

**Unimplemented Core Security Controls:**
- Risk: None of the PRD/architecture security controls exist in `src/Server/Program.cs` or `src/Agent/Worker.cs` yet: cookie auth (`HttpOnly`, `Secure`, `SameSite=Strict`), `PasswordHasher`, `security_stamp` + `is_disabled` checks, login rate limiting, CSRF protection on cookie-authenticated API calls and SignalR hubs, `owner_id` query isolation (returning 403), `UseForwardedHeaders()` (needed behind Azure Container Apps TLS termination so `Secure` cookies and IP rate limiting work properly), `UseHsts()`, CSP, `X-Content-Type-Options`, and `X-Frame-Options`.
- Files: `src/Server/Program.cs`, `src/Server/appsettings.json` (lines 8: `"AllowedHosts": "*"`), `src/Agent/Worker.cs`
- Current mitigation: Not applicable — no endpoints exist yet.
- Recommendations: Configure `ForwardedHeadersOptions` for ACA proxy, lock `AllowedHosts` via config in production, add CSRF/antiforgery headers for mutating cookie endpoints, enforce `owner_id` filters in every repository/endpoint query, and add automated 403 cross-user isolation tests in `tests/Server.Tests/`.

**Overly Broad Docker Build Context Copy:**
- Risk: `deploy/Dockerfile` line 11 runs `COPY . .` in the `publish` stage, copying `docs/`, `deploy/`, `src/web/`, `src/Agent/`, and `tests/` into the SDK image stage (though `.dockerignore` excludes `.git`, `.github`, `node_modules`, `bin`, `obj`, `src/Server/wwwroot`, `.env`, and `.env.*`).
- Files: `deploy/Dockerfile` (line 11), `.dockerignore`
- Current mitigation: `.dockerignore` blocks secret files (`.env`, `.env.*`, except `!.env.example` — existence noted only, contents not inspected).
- Recommendations: Copy only `ServerWatch.slnx`, `src/Contracts/`, and `src/Server/` into the `publish` stage.

## Performance Bottlenecks

**Docker Layer Cache Invalidation on Every Non-Server Edit:**
- Problem: `deploy/Dockerfile` executes `COPY . .` before `dotnet restore src/Server/Server.csproj`.
- Files: `deploy/Dockerfile` (lines 11–13)
- Cause: Copying the whole repository prior to `dotnet restore` invalidates the NuGet restore layer whenever docs, frontend, agent, or tests change.
- Improvement path: Copy only `src/Contracts/Contracts.csproj` and `src/Server/Server.csproj`, run `dotnet restore`, then copy `src/Contracts/` and `src/Server/`.

**Neon Free-Tier Auto-Suspend vs. 5-Second Polling & Per-Request DB Checks:**
- Problem: `docs/ARCHITECTURE.md` section 11 warns that Neon's free tier grants 100 compute hours/month (auto-suspends after 5 idle minutes) while staying continuously awake burns ~180 hours/month. Meanwhile, section 9 proposes 5-second UI polling and section 10 requires checking `security_stamp` and `is_disabled` on **every request**.
- Files: `docs/ARCHITECTURE.md` (sections 9, 10, 11)
- Cause: If an open browser tab polls every 5 s (720 requests/hour) and each request executes a Postgres query for `security_stamp`/`is_disabled`, Neon can never suspend and exhausts 100 compute hours in under 6 days of continuous viewing.
- Improvement path: Serve live stats and container status from in-memory agent heartbeat snapshots, cache `(userId -> security_stamp, is_disabled, role)` in memory (invalidated synchronously on user create/edit/disable/delete and loaded at startup), and keep health-check endpoints DB-free.

**Noisy 1-Second Log Loop in Agent Placeholder:**
- Problem: `src/Agent/Worker.cs` logs an `Information` message every 1000 ms indefinitely.
- Files: `src/Agent/Worker.cs` (lines 7–15)
- Cause: Unmodified .NET Worker Service template loop.
- Improvement path: Replace with the SignalR connection loop and 15-second heartbeat timer required by R14.

## Fragile Areas

**Single-Replica In-Memory State Coupling:**
- Files: `docs/ARCHITECTURE.md` (sections 8, 11), `AGENTS.md`
- Why fragile: Heartbeat timestamps (`last_seen`), outage timers (R14), live stats, and pending `cap_enforce_at` deadlines (R13) live in memory inside a single ACA replica (`min` = `max` = `1`, Single active revision mode). Any accidental scale-out or overlapping revision causes split-brain SignalR connections, missed/duplicate emails, or stale Offline badges.
- Safe modification: Enforce `minReplicas = maxReplicas = 1` and `Single` active revision mode in ACA deployment config; reload unsent `email_outbox` rows and pending `cap_enforce_at` timers from Postgres on startup; apply the 2-minute startup grace window before firing R14 outage alerts.
- Test coverage: None.

**Concurrent Admission, Reconciliation, and Ephemeral Host Ports:**
- Files: `docs/ARCHITECTURE.md` (sections 6, 7, 8)
- Why fragile: Parallel deploy/start/restart/redeploy/auto-resume actions can double-book user caps (R12) or server capacity (R8) without `pg_advisory_xact_lock` inside a single DB transaction. Docker assigns new random host ports on restart, so R18 tunnel ingress and `container_ports` can drift stale (causing 502s) if updates fail or reorder. Replayed `Hello` events risk false R15 crash emails unless `boot_id` and transition-to-`Crashed` checks are atomic.
- Safe modification: Route **all** admission checks through one `AdmissionService` using `pg_advisory_xact_lock`, name Docker containers `mrn-{containerId}` for idempotency, and update ports + tunnel ingress on every start event.
- Test coverage: None.

**Email Outbox Retry & Backoff Semantics:**
- Files: `docs/ARCHITECTURE.md` (sections 4, 8, 11)
- Why fragile: `email_outbox` tracks `attempts` and `sent_at`, and section 11 specifies loading pending work once at startup. Without bounded exponential backoff and periodic retry on transient Brevo HTTP 5xx/429 failures (without waking Neon when the queue is empty), failed alert emails could stall indefinitely until restart or loop tightly against Brevo quotas.
- Safe modification: Maintain an in-memory `Channel`/pending queue backed by Postgres writes on enqueue/failure, retry with capped exponential backoff and a max attempt ceiling, and query Postgres only on startup or when enqueueing/marking sent.
- Test coverage: None.

**Implicit Path Coupling Between Vite Output and Dockerfile:**
- Files: `src/web/vite.config.ts` (lines 14–17), `deploy/Dockerfile` (lines 7, 12), `.gitignore` (line 13), `.dockerignore` (line 8)
- Why fragile: `vite.config.ts` writes to `../Server/wwwroot` (`emptyOutDir: true`), and `deploy/Dockerfile` hardcodes `COPY --from=web-build /src/Server/wwwroot ./src/Server/wwwroot`. Moving either directory or renaming `outDir` breaks builds silently until Docker publish fails.
- Safe modification: Keep `src/web` and `src/Server` sibling directories as locked in `AGENTS.md`, or update all four files atomically if paths ever change.
- Test coverage: Verified only indirectly by the CI Docker build job.

## Scaling Limits

**Single Replica & Solo-Project Compute Envelope:**
- Current capacity: Designed for 1 ACA replica (`0.25 vCPU`, `0.5 GiB` RAM) and 2 Ubuntu `amd64` home servers (each reserving `0.5 vCPU` and `1024 MB` RAM for OS per R4/R8).
- Limit: No SignalR backplane (cannot scale beyond 1 backend replica); 100 Neon compute-hours/month; `$100` total project budget (`docs/PRD.md` section 6).
- Scaling path: Stay strictly single-replica for v1; if ever scaling beyond 1 replica or 2 servers, move heartbeat/timer state to PostgreSQL or Redis and add Azure SignalR Service.

**Unbounded Line Length in `last_logs` Storage (Planned Design):**
- Current capacity: `docs/ARCHITECTURE.md` section 7 stores the last `500` log lines in Postgres column `containers.last_logs`.
- Limit: Line count alone does not bound byte size — a container emitting multi-megabyte single-line JSON dumps could bloat Neon storage and WebSocket payloads.
- Scaling path: Enforce both a line limit (500 lines) and a byte cap (e.g., 64–128 KB tail truncation) in the Agent before sending `ContainerChanged` / `LogLines`.

## Dependencies at Risk

**Node Version Drift & Bleeding-Edge Frontend Packages:**
- Risk: `.github/workflows/ci.yml` (`node-version: 26`) and `deploy/Dockerfile` (`FROM node:26-alpine`) target Node 26, while the local development environment runs Node `v24.19.0`. There is no `.nvmrc` or `engines` field in `src/web/package.json`. Additionally, `src/web/package.json` uses very recent majors (`typescript: ~7.1.2`, `vite: ^8.4.5`, `react: ^19.3.1`, `@base-ui/react: ^1.10.0`, `shadcn: ^4.24.1`, `lucide-react: ^1.95.0`, `oxlint: ^1.98.0`, `@types/node: ^26.6.12`, `cn: ^0.5.2`). Because `@types/node` targets Node 26 while local Node is 24, Node-26-only APIs can pass local checks and fail at runtime on Node 24.
- Impact: Local-vs-CI runtime mismatches and potential ecosystem friction with brand-new major versions (e.g., TypeScript 7 tooling compatibility, `cn` package instead of `clsx`+`tailwind-merge` conventions).
- Migration plan: Align local, CI, and Dockerfile Node versions (pin `.nvmrc` and `package.json` `engines`) and avoid unrequested upgrades close to defense date.

**Locked-Stack Core Packages Not Yet Installed:**
- Risk: Core runtime dependencies mandated by `AGENTS.md` / `docs/PRD.md` are absent:
  - `src/Server/Server.csproj`: missing EF Core, Npgsql (`Npgsql.EntityFrameworkCore.PostgreSQL`), Data Protection EF Core store (`Microsoft.AspNetCore.DataProtection.EntityFrameworkCore`).
  - `src/Agent/Agent.csproj`: missing `Docker.DotNet` and `Microsoft.AspNetCore.SignalR.Client`.
  - `tests/Server.Tests/Server.Tests.csproj`: missing `Testcontainers.PostgreSql` and `Microsoft.AspNetCore.Mvc.Testing`.
- Impact: Package compatibility issues (especially against `net10.0` and EF Core 10) will not surface until added mid-sprint.
- Migration plan: Install and restore locked-stack packages together in the first implementation phase so any `net10.0` compatibility gaps appear immediately.

**Floating Major Action Tags in CI:**
- Risk: `.github/workflows/ci.yml` references floating major versions (`actions/checkout@v7`, `actions/setup-node@v7`, `actions/setup-dotnet@v6`, `docker/setup-buildx-action@v4`, `docker/build-push-action@v7`) rather than pinned commit SHAs.
- Impact: Upstream tag rewrites could break CI unexpectedly or introduce supply-chain risk.
- Migration plan: Pin GitHub Actions to verified full commit SHAs once the workflow is finalized.

## Missing Critical Features

**All MVP Requirements (R1–R17) Unimplemented:**
- Problem: Every requirement from R1 (auth + Admin seeding) through R17 (full UI workflows/states/errors) is currently absent from source code.
- Blocks: End-to-end course grading and defense on January 5, 2027.

**Ubuntu Host Deployment Artifacts Missing:**
- Problem: `deploy/agent.service` and `deploy/install-agent.sh` are 1-line placeholder stubs, and there is no Azure Container Apps manifest/provisioning script specifying `minReplicas = maxReplicas = 1`, Single active revision mode, and secret mapping.
- Blocks: Connecting the two physical Ubuntu servers and deploying the backend to Azure Container Apps.

**Deferred Requirement R18 (`cloudflared` / `morannon.systems`):**
- Problem: Cloudflare Tunnel integration and subdomain exposure are intentionally unbuilt.
- Blocks: External HTTPS URLs per container (optional `[Could]` requirement — keep deferred until R1–R17 pass per `AGENTS.md`).

## Test Coverage Gaps

**Entire Application Untested (Placeholder Test Only):**
- What's not tested: Everything — `tests/Server.Tests/UnitTest1.cs` contains only `PlaceholderTests.Placeholder_passes()` (`Assert.True(true)`).
- Files: `tests/Server.Tests/UnitTest1.cs`, `tests/Server.Tests/Server.Tests.csproj`
- Risk: High — regressions or logic bugs in auth, isolation, quotas, or alerting will go undetected.
- Priority: High

**No Reference from Tests to `src/Agent`:**
- What's not tested: Agent logic (Docker parameter builders, env-var redaction, `boot_id` reconciliation payloads, log tail truncation).
- Files: `tests/Server.Tests/Server.Tests.csproj` (references only `src/Server/Server.csproj`)
- Risk: Forbidden Docker options (privileged mode, host networking, volumes) or secret leaks could slip into the Agent without automated checks.
- Priority: High (add `<ProjectReference Include="..\..\src\Agent\Agent.csproj" />` inside `tests/Server.Tests/Server.Tests.csproj` rather than creating a new test project, respecting `AGENTS.md`).

**No Frontend Test Framework or E2E Tests:**
- What's not tested: UI rendering, form validation (R2/R3/R7), masked env vars (R7/R10), offline disabled controls (R16), and error/empty states (R17).
- Files: `src/web/package.json`
- Risk: Broken navigation, leaked plaintext env inputs, or enabled buttons while offline can only be caught manually.
- Priority: Medium

**Critical Domain Suites Required Once Implemented:**
- What's not tested: Admission math & `pg_advisory_xact_lock` concurrency (R8/R12), R13 5-minute grace cancellation & newest-first stopping, R14 2-minute outage detection & R5 shutdown suppression (plus no recovery email), R15 crash-vs-reboot `boot_id` reconciliation & no-auto-restart enforcement, R6 cross-user 403 isolation, R7/R10 env-var masking/log redaction, and `Program.cs` SPA fallback routing.
- Files: `src/Server/Features/`, `src/Server/Program.cs`, `src/Agent/`, `tests/Server.Tests/`
- Risk: High — these invariants map directly to mandatory PRD constraints and grading rubric items.
- Priority: High

---

*Concerns audit: 2026-12-22*
