---
last_mapped_commit: 89bb8e61bd39e29e816a84018e760feae9c361ed
last_mapped_at: 2026-12-22
---
# Coding Conventions

**Analysis Date:** 2026-12-22

## Naming Patterns

**Files:**
- Use PascalCase matching the primary type or entry point for C# files: `src/Server/Program.cs`, `src/Agent/Program.cs`, `src/Agent/Worker.cs`.
- Use `.csproj` names matching the containing directory and project namespace: `src/Server/Server.csproj`, `src/Agent/Agent.csproj`, `src/Contracts/Contracts.csproj`, `tests/Server.Tests/Server.Tests.csproj`.
- Keep the root solution in the XML `.slnx` format at `ServerWatch.slnx`.
- Use PascalCase for React component files (`.tsx`) and lowercase/kebab-case for utility/config files in `src/web/`: `src/web/src/App.tsx`, `src/web/src/main.tsx`, `src/web/src/lib/utils.ts`, `src/web/vite.config.ts`.
- Group backend feature code under vertical-slice folders inside `src/Server/Features/`: `Alerts/`, `Auth/`, `Containers/`, `Servers/`, `Tunnels/`, `Users/`.

**Functions:**
- **C#:** Use PascalCase for methods (`ExecuteAsync`, `Placeholder_passes`), async methods end with `Async`.
- **TypeScript/React:** Use PascalCase for React component functions (`App`) and camelCase for helpers, hooks, and callbacks.
- **Test methods (xUnit):** Follow `Subject_expectedBehavior` underscore naming as seen in `tests/Server.Tests/UnitTest1.cs`:

```csharp
namespace Server.Tests;

public class PlaceholderTests
{
    [Fact]
    public void Placeholder_passes()
    {
        Assert.True(true);
    }
}
```

**Variables:**
- **C#:** Use camelCase for local variables and primary-constructor parameters (`builder`, `app`, `host`, `logger`, `stoppingToken`).
- **TypeScript:** Use camelCase for state values and setters (`count`, `setCount`).

**Types:**
- **C#:** Use PascalCase for classes and services (`Worker`, `PlaceholderTests`). Use file-scoped namespaces matching the folder/project path (`namespace Agent;`, `namespace Server.Tests;`).
- **TypeScript:** Use PascalCase for component props, interfaces, and type aliases.

**Domain & Infrastructure Identifiers (from `docs/ARCHITECTURE.md` and `AGENTS.md`):**
- Use snake_case for PostgreSQL tables and columns (`users`, `servers`, `containers`, `container_env`, `container_ports`, `email_outbox`, `data_protection_keys`, `cpu_cap_millis`, `ram_cap_mb`, `owner_id`, `server_id`).
- Store CPU limits and usage as integer millicores (`500` = `0.5 vCPU`) and RAM as integer megabytes (`1024` = `1024 MB`).
- Name managed Docker containers `mrn-{containerId}`.
- Use PascalCase enum/state values in domain models (`Active`, `ShuttingDown`, `ShutDown`; `Pending`, `Running`, `Stopped`, `Crashed`, `CapExceeded`).

**Git Commits:**
- Follow Conventional Commits (`<type>: <imperative summary>`), matching repository history: `feat: initialize server-watch monorepo with shared package`, `feat: initialize web application with React, Vite, and Tailwind CSS`.

## Code Style

**Formatting:**
- Root `.editorconfig` defines repository-wide formatting rules:
  - `charset = utf-8`
  - `end_of_line = lf`
  - `insert_final_newline = true`
  - `indent_style = space`
  - `indent_size = 2`
  - `[*.md]` sets `trim_trailing_whitespace = false`
- No automated formatter (Prettier, Biome, or `dotnet format` CI check) is configured yet.
- Existing drift to normalize when editing files:
  - `src/Server/Program.cs`, `src/Agent/Program.cs`, and `src/Agent/Worker.cs` currently use CRLF line endings; `src/Server/Server.csproj` and `src/Agent/Agent.csproj` have mixed CRLF/LF.
  - `src/Contracts/Contracts.csproj` and `tests/Server.Tests/Server.Tests.csproj` contain a UTF-8 BOM.
  - `tests/Server.Tests/Server.Tests.csproj` and `src/web/src/index.css` lack a trailing newline.
  - C# files (`src/Agent/Worker.cs`, `tests/Server.Tests/UnitTest1.cs`) use 4-space indentation, diverging from `.editorconfig`'s global `indent_size = 2` (add a `[*.cs]` override if 4 spaces is the intended C# standard).
  - Frontend files mix quote/semicolon styles: `src/web/src/App.tsx` and `src/web/src/main.tsx` use single quotes without semicolons, `src/web/src/lib/utils.ts` uses double quotes without semicolons, and `src/web/vite.config.ts` uses double quotes with semicolons.

**Linting:**
- **Frontend (`src/web/.oxlintrc.json`):** Uses Oxlint (`oxlint` `^1.98.0`), not ESLint. Run via `npm run lint` in `src/web/`.
  - Plugins enabled: `react`, `typescript`, `oxc`.
  - Rules:
    - `react/rules-of-hooks`: `"error"`
    - `react/only-export-components`: `["warn", { "allowConstantExport": true }]`
  - Type-aware linting (`"options": { "typeAware": true }` with `tsrs`) is not enabled yet.
  - **CI gap:** `.github/workflows/ci.yml` runs `npx tsc --noEmit` and `npm run build`, but does not execute `npm run lint`.
- **TypeScript compiler (`src/web/tsconfig.app.json`, `src/web/tsconfig.node.json`):**
  - Target/lib: `es2023` (`DOM` added in `tsconfig.app.json`; `node` types in `tsconfig.node.json`).
  - Bundler mode: `moduleResolution: "bundler"`, `allowImportingTsExtensions: true`, `verbatimModuleSyntax: true`, `moduleDetection: "force"`, `noEmit: true`.
  - Checks enabled: `noUnusedLocals: true`, `noUnusedParameters: true`, `erasableSyntaxOnly: true`, `noFallthroughCasesInSwitch: true`, `skipLibCheck: true`.
  - Because `verbatimModuleSyntax` and `erasableSyntaxOnly` are enabled, always use `import type` for type-only imports and avoid non-erasable TS syntax (`enum`, parameter properties, namespaces).
  - `strict: true` is not explicitly declared in either `tsconfig.app.json` or `tsconfig.node.json` (relying on TypeScript `~7.1.2` defaults).
- **C# compiler (all four `.csproj` files):**
  - `<TargetFramework>net10.0</TargetFramework>`
  - `<Nullable>enable</Nullable>`
  - `<ImplicitUsings>enable</ImplicitUsings>`
  - No `Directory.Build.props`, `.globalconfig`, Roslyn analyzer package, or `TreatWarningsAsErrors` setting is configured yet.

**Styling & UI (`src/web/`):**
- Use Tailwind CSS v4 (`@tailwindcss/vite`) with theme tokens defined in `src/web/src/index.css` via `@theme inline` and CSS custom properties (`:root` / `.dark`, `oklch(...)` palette, `Geist Variable` font).
- Use shadcn/ui (`style: "base-nova"`, `baseColor: "neutral"`, `iconLibrary: "lucide"`, `rsc: false`, `cssVariables: true`) configured in `src/web/components.json`.
- Merge conditional class names with `cn` re-exported from `src/web/src/lib/utils.ts`:

```ts
export { cn } from "cn"
```

## Import Organization

**Order:**
1. **TypeScript/React (`src/web/src/App.tsx`, `src/web/src/main.tsx`, `src/web/vite.config.ts`):**
   - External/framework imports (`react`, `react-dom/client`, `@tailwindcss/vite`, `@vitejs/plugin-react`, `node:url`, `vite`)
   - Relative asset/component imports (`./assets/hero.png`, `./App.tsx`)
   - CSS side-effect imports (`./index.css`, `./App.css`)
   - Note: `allowImportingTsExtensions: true` is enabled, so relative `.tsx` imports may include the extension (`import App from './App.tsx'`).
2. **C# (`src/Server/`, `src/Agent/`, `tests/Server.Tests/`):**
   - Rely on `<ImplicitUsings>enable</ImplicitUsings>` for standard framework namespaces and `<Using Include="Xunit" />` in `tests/Server.Tests/Server.Tests.csproj`.
   - Import project namespaces explicitly where needed (e.g., `using Agent;` in `src/Agent/Program.cs`).

**Path Aliases:**
- **Frontend:** `@/*` maps to `./src/*` across `src/web/tsconfig.json`, `src/web/tsconfig.app.json`, `src/web/vite.config.ts`, and `src/web/components.json`:
  - `@/components` → `src/web/src/components`
  - `@/components/ui` → `src/web/src/components/ui`
  - `@/lib` → `src/web/src/lib`
  - `@/lib/utils` → `src/web/src/lib/utils`
  - `@/hooks` → `src/web/src/hooks`
- **Backend:** No path aliases; use project references (`src/Server/Server.csproj` and `src/Agent/Agent.csproj` reference `src/Contracts/Contracts.csproj`; `tests/Server.Tests/Server.Tests.csproj` references `src/Server/Server.csproj`).

## Error Handling

**Patterns:**
- **Current scaffold:** Minimal entry points (`src/Server/Program.cs`, `src/Agent/Program.cs`, `src/Agent/Worker.cs`) rely on default ASP.NET Core / Generic Host exception handling and `CancellationToken` propagation (`stoppingToken`).
- **Required conventions (from `docs/ARCHITECTURE.md` and `AGENTS.md`):**
  - Return generic authentication errors on invalid login credentials (R1).
  - Return `403` when a Standard User accesses another user's resource (R6).
  - Return `409` when an action targets a server whose agent is disconnected — never queue offline actions (R16).
  - Run capacity/cap admission checks and reservations inside one PostgreSQL transaction holding `pg_advisory_xact_lock` to prevent parallel double-booking (R8, R12).
  - Delete the `Pending` container record and return the error if initial image pull or start fails (R7).
  - Never auto-restart crashed containers (R15).
  - Never enable Docker privileged mode, host networking, or volumes (R7).
  - Never add Wake-on-LAN or remote power-on controls (R5).
  - Never send recovery emails when a server reconnects after an outage (R14).

## Logging

**Framework:** `Microsoft.Extensions.Logging` (`ILogger<T>`) on the backend (`src/Server/`, `src/Agent/`).

**Patterns:**
- Configure log levels in `src/Server/appsettings.json` / `src/Server/appsettings.Development.json` (`Default: Information`, `Microsoft.AspNetCore: Warning`) and `src/Agent/appsettings.json` / `src/Agent/appsettings.Development.json` (`Default: Information`, `Microsoft.Hosting.Lifetime: Information`).
- Guard formatted log calls with `logger.IsEnabled(...)` and use structured message templates with named placeholders rather than string interpolation, as shown in `src/Agent/Worker.cs`:

```csharp
if (logger.IsEnabled(LogLevel.Information))
{
    logger.LogInformation("Worker running at: {time}", DateTimeOffset.Now);
}
```

- **Security constraint (R7, R10, `docs/ARCHITECTURE.md`):** Never log environment-variable values, request bodies, or SignalR command payloads.
- Keep `src/Server/appsettings.json` free of secrets; supply runtime secrets via environment variables (see `.env.example` for names; do not commit `.env`).

## Comments

**When to Comment:**
- Keep code self-documenting; reserve comments for external references or placeholder intent (e.g., `// https://vite.dev/config/` in `src/web/vite.config.ts`, `# Placeholder only. ...` in `deploy/agent.service` and `deploy/install-agent.sh`, section comments like `/* Bundler mode */` and `/* Linting */` in `src/web/tsconfig.app.json`).
- No XML documentation comments or JSDoc/TSDoc blocks are currently present.

**JSDoc/TSDoc:**
- Not currently used; `<GenerateDocumentationFile>` is not enabled in `.csproj` files.

## Function Design

**Size:** Keep entry points concise and delegate work to feature modules or hosted services (`src/Server/Program.cs` is 7 lines, `src/Agent/Program.cs` is 7 lines, `src/Agent/Worker.cs` is 16 lines).

**Parameters:**
- Use C# primary constructors for dependency injection in services and workers (`public class Worker(ILogger<Worker> logger) : BackgroundService` in `src/Agent/Worker.cs`).
- Accept and propagate `CancellationToken` in async background methods (`ExecuteAsync(CancellationToken stoppingToken)`).
- Pass explicit props and avoid unused parameters (`noUnusedParameters: true` in TypeScript).

**Return Values:**
- Return `Task` / `Task<T>` for async .NET methods.
- Let `src/web/vite.config.ts` build static assets directly to `../Server/wwwroot` (`emptyOutDir: true`) so ASP.NET Core serves the SPA from one origin without CORS.

## Module Design

**Exports:**
- **Frontend:** Use default export for root app component (`export default App` in `src/web/src/App.tsx`) and named exports for utilities (`export { cn } from "cn"` in `src/web/src/lib/utils.ts`) to satisfy `react/only-export-components`.
- **Backend:** Keep shared DTOs and SignalR hub interfaces in `src/Contracts` so `src/Server` and `src/Agent` share one contract layer without adding extra projects (`AGENTS.md`).
- **Scope constraint (`AGENTS.md`):** Keep exactly one root solution (`ServerWatch.slnx`) containing `src/Server`, `src/Agent`, `src/Contracts`, and `tests/Server.Tests`, plus `src/web` and `deploy`. Do not introduce unrequested projects or architectural layers.

**Barrel Files:**
- None currently used. Prefer direct module imports using `@/` aliases on the frontend and explicit namespaces on the backend.

---

*Convention analysis: 2026-12-22*
