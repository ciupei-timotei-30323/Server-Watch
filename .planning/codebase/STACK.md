---
last_mapped_commit: 89bb8e61bd39e29e816a84018e760feae9c361ed
last_mapped_at: 2026-12-22
---
# Technology Stack

**Analysis Date:** 2026-12-22

> **Current repo state:** The repository is currently a scaffolded skeleton (`src/Server`, `src/Agent`, `src/Contracts`, `src/web`, `tests/Server.Tests`, `deploy`). Packages and infrastructure required by `docs/PRD.md`, `docs/ARCHITECTURE.md`, and `AGENTS.md` that are **not yet installed** in project files are explicitly marked **(planned — locked stack, not yet installed)**.

## Languages

**Primary:**
- C# (`.NET 10` / `net10.0`, nullable & implicit usings enabled) - Backend API (`src/Server/`), host agent worker (`src/Agent/`), shared contracts (`src/Contracts/`), and tests (`tests/Server.Tests/`)
- TypeScript `~7.1.2` (TSX, `target: es2023`, `verbatimModuleSyntax: true`, `erasableSyntaxOnly: true`) - Frontend SPA (`src/web/src/`)

**Secondary:**
- CSS (Tailwind CSS v4 syntax via `@import "tailwindcss"` and `@theme inline`) - Frontend styling (`src/web/src/index.css`, `src/web/src/App.css`)
- HTML5 - SPA entry document (`src/web/index.html`)
- Shell / systemd unit syntax - Agent deployment placeholders (`deploy/install-agent.sh`, `deploy/agent.service`)
- Dockerfile - Multi-stage server container build (`deploy/Dockerfile`)
- YAML - GitHub Actions CI workflow (`.github/workflows/ci.yml`)

## Runtime

**Environment:**
- .NET `10.0` (`TargetFramework: net10.0` across all `.csproj` files; local SDK `10.0.401`; CI `10.0.x`; container images `mcr.microsoft.com/dotnet/sdk:10.0` and `mcr.microsoft.com/dotnet/aspnet:10.0`)
- Node.js `26` in CI and Docker (`node:26-alpine` in `deploy/Dockerfile`, `node-version: 26` in `.github/workflows/ci.yml`); local machine currently runs `v24.19.0`

**Package Manager:**
- **Frontend:** `npm` (local `11.17.0`)
  - Lockfile: present (`src/web/package-lock.json`)
- **Backend:** NuGet via `dotnet restore`
  - Lockfile: missing (no `packages.lock.json` present)

## Frameworks

**Core:**
- ASP.NET Core (`Microsoft.NET.Sdk.Web`, `net10.0`) - Single-process HTTP server and static SPA host (`src/Server/Server.csproj`, `src/Server/Program.cs`). Currently serves static files only (`UseDefaultFiles`, `UseStaticFiles`)
- .NET Worker Service (`Microsoft.NET.Sdk.Worker`, `Microsoft.Extensions.Hosting` `10.0.12`) - Background host daemon (`src/Agent/Agent.csproj`, `src/Agent/Program.cs`, `src/Agent/Worker.cs`)
- Shared Class Library (`Microsoft.NET.Sdk`, `net10.0`) - Reserved for DTOs and SignalR hub contracts shared by `Server` and `Agent` (`src/Contracts/Contracts.csproj`; currently empty)
- React `^19.3.1` / `react-dom` `^19.3.1` - Frontend UI library (`src/web/package.json`)
- Tailwind CSS `^4.3.5` + `@tailwindcss/vite` `^4.3.5` - Utility-first styling (`src/web/vite.config.ts`, `src/web/src/index.css`)
- shadcn/ui (`shadcn` `^4.24.1`, style `base-nova`, `@base-ui/react` `^1.10.0`) - UI component primitives and design tokens (`src/web/components.json`, `src/web/src/index.css`)

**Testing:**
- xUnit `2.9.3` + `xunit.runner.visualstudio` `3.1.4` - .NET unit/integration test runner (`tests/Server.Tests/Server.Tests.csproj`, `tests/Server.Tests/UnitTest1.cs`)
- `Microsoft.NET.Test.Sdk` `17.14.1` - .NET test host
- `coverlet.collector` `6.0.4` - Code coverage collector
- Testcontainers PostgreSQL *(planned — locked in `docs/ARCHITECTURE.md`, not yet referenced in `tests/Server.Tests/Server.Tests.csproj`)*
- Frontend test framework: Not detected (`src/web/package.json` has no test script or test runner)

**Build/Dev:**
- Vite `^8.4.5` + `@vitejs/plugin-react` `^6.3.1` (Oxc-based) - Frontend bundler outputting static assets directly to `src/Server/wwwroot` (`src/web/vite.config.ts`)
- Oxlint `^1.98.0` - Frontend linter with `react`, `typescript`, and `oxc` plugins (`src/web/.oxlintrc.json`)
- `.NET` XML Solution (`ServerWatch.slnx`) - Root solution linking `src/Agent/Agent.csproj`, `src/Contracts/Contracts.csproj`, `src/Server/Server.csproj`, and `tests/Server.Tests/Server.Tests.csproj`
- Docker Buildx - Multi-stage image build (`deploy/Dockerfile`, `.github/workflows/ci.yml`)

## Key Dependencies

**Critical (currently installed):**
- `Microsoft.Extensions.Hosting` `10.0.12` (`src/Agent/Agent.csproj`) - Generic host and `BackgroundService` lifecycle for the host agent
- `@base-ui/react` `^1.10.0` (`src/web/package.json`) - Accessible unstyled primitives backing the `base-nova` shadcn/ui preset
- `class-variance-authority` `^0.7.1`, `cn` `^0.5.2`, `tw-animate-css` `^1.5.0` (`src/web/package.json`, `src/web/src/lib/utils.ts`) - Variant styling, class merging, and animation utilities for shadcn/ui
- `lucide-react` `^1.95.0` (`src/web/package.json`) - Icon library (`components.json` sets `"iconLibrary": "lucide"`)
- `@fontsource-variable/geist` `^5.3.1` (`src/web/package.json`, `src/web/src/index.css`) - Bundled Geist Variable sans-serif font (outputs `.woff2` assets into `src/Server/wwwroot/assets/`)

**Infrastructure (planned — locked stack per `docs/ARCHITECTURE.md` & `AGENTS.md`, not yet installed):**
- EF Core + Npgsql PostgreSQL provider - Database ORM and startup migrations for Neon PostgreSQL (`src/Server/Server.csproj`)
- ASP.NET Core Data Protection (EF Core key persistence) - Encrypt container env vars and cookie sessions with keys persisted in PostgreSQL (`data_protection_keys` table)
- `Docker.DotNet` - Local Docker Engine API client for constrained container lifecycle, stats, events, and log streaming (`src/Agent/Agent.csproj`)
- ASP.NET Core SignalR (server + .NET client) - Outbound WebSocket transport (`/hubs/agent`, `/hubs/logs`)
- ASP.NET Core `PasswordHasher` + Cookie Authentication - Session management and password hashing (`src/Server`)
- `Testcontainers` (PostgreSQL module) - Integration tests with real PostgreSQL (`tests/Server.Tests/Server.Tests.csproj`)

**Critical constraints from `AGENTS.md` / `docs/PRD.md`:**
- Do **not** add extra projects or layers beyond `Server`, `Agent`, `Contracts`, `Server.Tests`, `src/web`, and `deploy`.
- Never enable Docker privileged mode, host networking, or volumes.
- Always reserve `0.5 vCPU` (`500m`) and `1024 MB` RAM per Ubuntu host.
- Keep R18 (`cloudflared` / `morannon.systems`) deferred until R1–R17 are complete and requested.

## Configuration

**Environment:**
- `.env.example` exists in repo root (contents not inspected per secrets policy). `.env` and `.env.*` (except `.env.example`) are excluded in both `.gitignore` and `.dockerignore`.
- .NET host configuration uses standard `appsettings.json` and `appsettings.Development.json` in `src/Server/` and `src/Agent/` (currently logging levels and `AllowedHosts: "*"` only).
- Local launch profiles define dev URLs in `src/Server/Properties/launchSettings.json` (`http://localhost:5067`, `https://localhost:7126`) and `DOTNET_ENVIRONMENT=Development` in `src/Agent/Properties/launchSettings.json`.
- Target production runtime secrets (per `docs/ARCHITECTURE.md`, not yet wired in code):
  - Backend: `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_EMAIL`, `DATABASE_URL`, `BREVO_API_KEY`, `AGENT_KEY_1`, `AGENT_KEY_2` (plus deferred R18: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_ZONE_ID`).
  - Agent (`/etc/morannon-agent.env`): `BACKEND_URL`, `AGENT_KEY`.

**Build:**
- `ServerWatch.slnx` - Root .NET solution
- `src/web/vite.config.ts` - Path alias `@` → `./src`; `build.outDir: "../Server/wwwroot"`, `emptyOutDir: true`
- `src/web/tsconfig.json`, `src/web/tsconfig.app.json`, `src/web/tsconfig.node.json` - Project-referenced TypeScript configs (strict unused checks, `noEmit: true`, bundler resolution)
- `src/web/components.json` - shadcn/ui CLI config (`style: "base-nova"`, `rsc: false`, aliases `@/components`, `@/components/ui`, `@/lib`, `@/lib/utils`, `@/hooks`)
- `src/web/.oxlintrc.json` - Oxlint rules (`react/rules-of-hooks: error`, `react/only-export-components: warn`)
- `.editorconfig` - UTF-8, LF line endings, final newline, 2-space indentation
- `deploy/Dockerfile` - 3-stage build: `node:26-alpine` (builds SPA to `/src/Server/wwwroot`) → `mcr.microsoft.com/dotnet/sdk:10.0` (publishes `Server.csproj` Release) → `mcr.microsoft.com/dotnet/aspnet:10.0` (runs `dotnet Server.dll`)
- `.dockerignore` - Excludes `.git`, `.github`, `bin`, `obj`, `node_modules`, `src/web/dist`, `src/Server/wwwroot`, and `.env` files

## Platform Requirements

**Development:**
- .NET 10 SDK (`10.0.x`)
- Node.js (`26` matches CI/Docker; `24.19.0` also currently builds locally) and `npm`
- Docker Engine (for building `deploy/Dockerfile` and, once implemented, running `Agent` and `Testcontainers` tests)

**Production:**
- **Control plane (backend + static SPA):** Azure Container Apps — single container (`deploy/Dockerfile`), `0.25 vCPU`, `0.5 GiB` RAM, **`minReplicas = maxReplicas = 1`**, Single active revision mode, external HTTPS ingress, runtime secrets stored on the app (per `AGENTS.md` and `docs/ARCHITECTURE.md`).
- **Host agents (2 nodes):** Physical Ubuntu Server (`amd64` assumed) machines on the home LAN running `src/Agent` as a `systemd` service (`deploy/agent.service`, `deploy/install-agent.sh` — currently placeholders) with local Docker Engine access and outbound WSS connectivity (no inbound router ports).
- **Target registries for user workloads (R7):** Public `ghcr.io` and public Docker Hub only.

---

*Stack analysis: 2026-12-22*
