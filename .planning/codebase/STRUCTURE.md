---
last_mapped_commit: 89bb8e61bd39e29e816a84018e760feae9c361ed
last_mapped_at: 2026-12-22
---
# Codebase Structure

**Analysis Date:** 2026-12-22

## Directory Layout

```text
Server-Watch/
├── .github/
│   ├── copilot-instructions.md   # Repository constraints mirror of AGENTS.md
│   └── workflows/
│       └── ci.yml                # GitHub Actions: web build, .NET build/test, Docker build
├── .planning/
│   └── codebase/                 # GSD codebase mapping documents
├── deploy/
│   ├── agent.service             # Placeholder for Ubuntu systemd unit file
│   ├── Dockerfile                # Multi-stage image build (Node 26 web → .NET 10 Server)
│   └── install-agent.sh          # Placeholder for Ubuntu agent install script
├── docs/
│   ├── ARCHITECTURE.md           # Target architecture spec (currently untracked in git)
│   └── PRD.md                    # Source-of-truth product requirements (R1–R18)
├── src/
│   ├── Agent/                    # .NET 10 Worker Service (Ubuntu host agent)
│   │   ├── Properties/
│   │   │   └── launchSettings.json
│   │   ├── Agent.csproj
│   │   ├── appsettings.Development.json
│   │   ├── appsettings.json
│   │   ├── Program.cs            # Worker host entry point
│   │   └── Worker.cs             # Placeholder 1s background loop
│   ├── Contracts/                # Shared .NET 10 class library (Server ↔ Agent)
│   │   └── Contracts.csproj      # Empty library awaiting DTOs & hub interfaces
│   ├── Server/                   # ASP.NET Core .NET 10 web app (API + SPA host)
│   │   ├── Features/             # Vertical-slice feature directories (placeholders)
│   │   │   ├── Alerts/.gitkeep
│   │   │   ├── Auth/.gitkeep
│   │   │   ├── Containers/.gitkeep
│   │   │   ├── Servers/.gitkeep
│   │   │   ├── Tunnels/.gitkeep  # R18 deferred
│   │   │   └── Users/.gitkeep
│   │   ├── Properties/
│   │   │   └── launchSettings.json
│   │   ├── wwwroot/              # Generated Vite build output (gitignored)
│   │   ├── appsettings.Development.json
│   │   ├── appsettings.json
│   │   ├── Program.cs            # Minimal ASP.NET Core static-file host
│   │   └── Server.csproj
│   └── web/                      # React 19 + Vite 8 + TypeScript + shadcn/ui SPA
│       ├── public/
│       │   ├── favicon.svg
│       │   └── icons.svg
│       ├── src/
│       │   ├── assets/
│       │   │   ├── hero.png
│       │   │   ├── react.svg
│       │   │   └── vite.svg
│       │   ├── lib/
│       │   │   └── utils.ts      # Re-exports `cn` for shadcn/ui
│       │   ├── App.css
│       │   ├── App.tsx           # Starter Vite counter view
│       │   ├── index.css         # Tailwind v4 + shadcn theme variables + Geist font
│       │   └── main.tsx          # React root mount
│       ├── .gitignore
│       ├── .oxlintrc.json        # Oxlint config (react, typescript, oxc plugins)
│       ├── components.json       # shadcn/ui config (base-nova style, lucide icons)
│       ├── index.html
│       ├── package.json
│       ├── package-lock.json
│       ├── README.md
│       ├── tsconfig.app.json
│       ├── tsconfig.json
│       ├── tsconfig.node.json
│       └── vite.config.ts        # Outputs build to ../Server/wwwroot
├── tests/
│   └── Server.Tests/             # xUnit test project referencing Server.csproj
│       ├── Server.Tests.csproj
│       └── UnitTest1.cs          # Placeholder passing test
├── .dockerignore
├── .editorconfig                 # UTF-8, LF, 2-space indent rules
├── .env.example                  # Example env var template (contents not read)
├── .gitignore
├── AGENTS.md                     # Hard project constraints and requirement tracking
├── README.md                     # Layout overview and local CLI commands
└── ServerWatch.slnx              # Root .NET XML solution file (4 projects)
```

## Directory Purposes

**`src/Server/`:**
- Purpose: Single deployable backend hosting REST APIs, SignalR hubs, background jobs, EF Core/Npgsql, and compiled SPA assets.
- Contains: ASP.NET Core project config, `Program.cs`, `appsettings*.json`, `Features/*` vertical slices, and generated `wwwroot/`.
- Key files: `src/Server/Program.cs`, `src/Server/Server.csproj`, `src/Server/appsettings.json`.

**`src/Server/Features/`:**
- Purpose: Vertical-slice feature modules matching `docs/ARCHITECTURE.md`.
- Contains: Currently only `.gitkeep` markers for `Alerts`, `Auth`, `Containers`, `Servers`, `Tunnels`, and `Users`.
- Key files: `src/Server/Features/{Alerts,Auth,Containers,Servers,Tunnels,Users}/.gitkeep`.

**`src/Agent/`:**
- Purpose: Host daemon deployed on each physical Ubuntu server to connect outbound to `Server` and manage Docker.
- Contains: .NET Worker Service bootstrap and background worker class.
- Key files: `src/Agent/Program.cs`, `src/Agent/Worker.cs`, `src/Agent/Agent.csproj`.

**`src/Contracts/`:**
- Purpose: Shared types between `Server` and `Agent` (DTOs, SignalR hub contracts, state enums).
- Contains: Currently only `Contracts.csproj`; no `.cs` files yet.
- Key files: `src/Contracts/Contracts.csproj`.

**`src/web/`:**
- Purpose: Frontend SPA source code and tooling.
- Contains: React 19 + Vite 8 + TypeScript project configured for Tailwind CSS v4 and shadcn/ui (`base-nova` style).
- Key files: `src/web/package.json`, `src/web/vite.config.ts`, `src/web/components.json`, `src/web/src/main.tsx`, `src/web/src/App.tsx`, `src/web/src/index.css`, `src/web/src/lib/utils.ts`.

**`tests/Server.Tests/`:**
- Purpose: Unit and integration test suite for `src/Server`.
- Contains: xUnit project referencing `src/Server/Server.csproj`.
- Key files: `tests/Server.Tests/Server.Tests.csproj`, `tests/Server.Tests/UnitTest1.cs`.

**`deploy/`:**
- Purpose: Container image definition and host-agent deployment files.
- Contains: Production multi-stage `Dockerfile` for `Server`, plus placeholder `agent.service` and `install-agent.sh`.
- Key files: `deploy/Dockerfile`, `deploy/agent.service`, `deploy/install-agent.sh`.

**`docs/`:**
- Purpose: Product and architecture specifications.
- Contains: Locked PRD and target architecture documentation.
- Key files: `docs/PRD.md`, `docs/ARCHITECTURE.md`.

**`.github/`:**
- Purpose: CI automation and assistant instructions.
- Contains: GitHub Actions verification workflow and Copilot mirror of `AGENTS.md`.
- Key files: `.github/workflows/ci.yml`, `.github/copilot-instructions.md`.

## Key File Locations

**Entry Points:**
- `src/Server/Program.cs`: ASP.NET Core web server entry point (serves static files from `wwwroot/`).
- `src/Agent/Program.cs`: .NET Worker Service entry point (registers `Worker`).
- `src/Agent/Worker.cs`: Agent `BackgroundService` execution loop.
- `src/web/index.html`: Browser HTML shell loading `/src/main.tsx`.
- `src/web/src/main.tsx`: React root mount rendering `App`.

**Configuration:**
- `ServerWatch.slnx`: Root .NET solution listing all 4 `.csproj` projects.
- `src/Server/appsettings.json` / `src/Server/appsettings.Development.json`: Server logging and `AllowedHosts` config.
- `src/Server/Properties/launchSettings.json`: Local dev URLs (`http://localhost:5067`, `https://localhost:7126`).
- `src/Agent/appsettings.json` / `src/Agent/appsettings.Development.json`: Agent logging config.
- `src/Agent/Properties/launchSettings.json`: Agent local `DOTNET_ENVIRONMENT=Development` profile.
- `src/web/vite.config.ts`: React + Tailwind plugins, `@` path alias → `./src`, `build.outDir` → `../Server/wwwroot`.
- `src/web/components.json`: shadcn/ui aliases (`@/components`, `@/components/ui`, `@/lib/utils`, `@/hooks`).
- `src/web/tsconfig.json`, `src/web/tsconfig.app.json`, `src/web/tsconfig.node.json`: Strict TypeScript project references.
- `src/web/.oxlintrc.json`: Oxlint rules (`react/rules-of-hooks`, `react/only-export-components`).
- `.editorconfig`: UTF-8, LF, final newline, 2-space indent baseline. (Note: existing .NET scaffold files currently contain CRLF and 4-space indentation.)
- `.github/workflows/ci.yml`: CI verification pipeline (Node 26, .NET 10, Docker Buildx).
- `deploy/Dockerfile`: Multi-stage container build for `Server`.
- `.env.example`: Environment variable template (existence noted only).

**Core Logic (Current & Reserved):**
- `src/Server/Features/Auth/`: Reserved for R1 login/logout/session/Admin seeding.
- `src/Server/Features/Users/`: Reserved for R2/R3 user profile email update, account CRUD, caps, disable/delete.
- `src/Server/Features/Containers/`: Reserved for R6–R12 deploy, admission checks, lifecycle, logs, quota display.
- `src/Server/Features/Servers/`: Reserved for R4/R5/R16 server monitoring, shutdown/resume, offline tracking.
- `src/Server/Features/Alerts/`: Reserved for R13–R15 cap-reduction, outage, and crash email outbox/dispatch.
- `src/Server/Features/Tunnels/`: Reserved for R18 Cloudflare Tunnel integration (deferred until R1–R17 complete and requested).
- `src/Contracts/`: Reserved for DTOs, enums, and SignalR hub contracts shared by `Server` and `Agent`.

**Testing:**
- `tests/Server.Tests/Server.Tests.csproj`: xUnit + coverlet project referencing `src/Server/Server.csproj`.
- `tests/Server.Tests/UnitTest1.cs`: Placeholder test (`PlaceholderTests.Placeholder_passes`).

## Naming Conventions

**Files:**
- .NET projects & C# files: PascalCase (`Server.csproj`, `Agent.csproj`, `Contracts.csproj`, `Program.cs`, `Worker.cs`, `UnitTest1.cs`).
- Solution file: `ServerWatch.slnx` (modern XML solution format, PascalCase).
- React/TypeScript components & styles: PascalCase for components (`App.tsx`, `App.css`); lowercase for entries/utilities (`main.tsx`, `index.css`, `utils.ts`).
- Feature slice directories: PascalCase plural/domain names under `src/Server/Features/` (`Alerts`, `Auth`, `Containers`, `Servers`, `Tunnels`, `Users`).
- Deployment scripts: kebab-case / lowercase (`agent.service`, `install-agent.sh`, `Dockerfile`).

**Directories:**
- .NET projects under `src/` and `tests/`: PascalCase matching project/namespace name (`src/Server`, `src/Agent`, `src/Contracts`, `tests/Server.Tests`).
- Frontend project under `src/`: lowercase (`src/web`).
- Frontend subdirectories: lowercase (`src/web/src/assets`, `src/web/src/lib`, and configured shadcn targets `src/web/src/components/ui`, `src/web/src/hooks`).
- Non-code top-level folders: lowercase (`deploy`, `docs`).

## Where to Add New Code

**New Backend Feature / Endpoint:**
- Primary code: `src/Server/Features/<Feature>/` using the existing folders:
  - Login, logout, session, Admin seeding (R1): `src/Server/Features/Auth/`
  - Settings email edit, Admin user CRUD, caps, disable/delete (R2, R3): `src/Server/Features/Users/`
  - Deploy, `AdmissionService`, lifecycle, logs, quotas (R6–R12): `src/Server/Features/Containers/`
  - Host metrics, heartbeats, shutdown/resume, offline tracking (R4, R5, R16): `src/Server/Features/Servers/`
  - Email outbox, Brevo sender, R13/R14/R15 alert logic: `src/Server/Features/Alerts/`
  - Cloudflare Tunnels (R18 — do not implement until requested): `src/Server/Features/Tunnels/`
- Wire-up: Register services, endpoints, hubs, and hosted services in `src/Server/Program.cs`.
- Tests: `tests/Server.Tests/` (do not add separate test projects).

**Shared Server ↔ Agent Contracts (DTOs, Hub Interfaces, Enums):**
- Primary code: `src/Contracts/` (automatically referenced by both `src/Server/Server.csproj` and `src/Agent/Agent.csproj`).

**New Agent Behavior (Docker control, SignalR client, telemetry):**
- Primary code: `src/Agent/` (register services in `src/Agent/Program.cs`, run background logic from `src/Agent/Worker.cs` or sibling classes in `Agent` namespace).
- Deployment artifacts (when requested): `deploy/agent.service` and `deploy/install-agent.sh`.

**New Frontend Feature / Page / Component:**
- shadcn/ui primitives: `src/web/src/components/ui/` (configured via `src/web/components.json`, imported with `@/components/ui/...`).
- Shared components: `src/web/src/components/` (`@/components/...`).
- Custom React hooks: `src/web/src/hooks/` (`@/hooks/...`).
- Helpers / API clients: `src/web/src/lib/` (`@/lib/...`).
- Root wiring: `src/web/src/App.tsx` and `src/web/src/main.tsx`.

**Utilities:**
- Frontend class-name / shared helpers: `src/web/src/lib/utils.ts` or new modules in `src/web/src/lib/`.
- Backend cross-cutting helpers: Place inside the owning feature slice under `src/Server/Features/<Feature>/` or shared directly in `src/Server/` — do not add new `.csproj` projects (`AGENTS.md`).

**Do NOT Create:**
- Additional `.csproj` projects outside `Server`, `Agent`, `Contracts`, and `Server.Tests`.
- Separate frontend deployment targets outside `src/Server/wwwroot/`.
- R18 (`Tunnels` / `cloudflared`) implementation before R1–R17 are complete and requested.

## Special Directories

**`src/Server/wwwroot/`:**
- Purpose: Compiled static output of `src/web` served by ASP.NET Core.
- Generated: Yes (by `npm run build` in `src/web` and `web-build` stage in `deploy/Dockerfile`).
- Committed: No (excluded in `.gitignore` and `.dockerignore`).

**`src/web/node_modules/`:**
- Purpose: Installed npm dependencies for the Vite/React app.
- Generated: Yes (by `npm ci`).
- Committed: No (excluded in `.gitignore` and `.dockerignore`).

**`src/*/bin/`, `src/*/obj/`, `tests/*/bin/`, `tests/*/obj/`:**
- Purpose: .NET restore, compilation, and intermediate build artifacts.
- Generated: Yes (by `dotnet restore`/`dotnet build`).
- Committed: No (excluded in `.gitignore` and `.dockerignore`).

**`.planning/codebase/`:**
- Purpose: GSD codebase architecture, structure, stack, conventions, testing, and concerns maps.
- Generated: Yes (by `/gsd-map-codebase`).
- Committed: Managed by orchestrator.

---

*Structure analysis: 2026-12-22*
