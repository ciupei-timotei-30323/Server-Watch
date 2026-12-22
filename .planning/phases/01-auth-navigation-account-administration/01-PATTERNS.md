# Phase 1: Auth, Navigation & Account Administration - Pattern Map

**Mapped:** 2026-12-22
**Files analyzed:** 20
**Analogs found:** 10 / 20

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/Server/Program.cs` | config/composition root | request-response, startup I/O | `src/Server/Program.cs` | exact existing asset (replace scaffold) |
| `src/Server/Data/ServerDbContext.cs` | data/context | CRUD, migrations | No existing EF analog | no analog; use RESEARCH.md recommendation |
| `src/Server/Models/UserAccount.cs` | model/entity | CRUD | No existing entity analog | no analog; use architecture data model |
| `src/Server/Features/Auth/AuthEndpoints.cs` | controller/minimal API | request-response | `src/Server/Program.cs` | role-match / skeleton only |
| `src/Server/Features/Auth/AuthSeeder.cs` | service/startup hosted logic | batch, transaction | `src/Server/Program.cs` | role-match / skeleton only |
| `src/Server/Features/Users/UserEndpoints.cs` | controller/minimal API | request-response, CRUD | `src/Server/Program.cs` | role-match / skeleton only |
| `src/Server/Features/Users/UserStore.cs` | service/repository | CRUD, transaction | No existing analog | no analog; use RESEARCH.md vertical slice |
| `src/Server/Migrations/*` | migration | schema I/O | No existing migration analog | no analog; EF Core generated output |
| `src/web/src/App.tsx` | component/router shell | request-response | `src/web/src/App.tsx` | exact existing asset (replace starter) |
| `src/web/src/main.tsx` | component/bootstrap | startup/UI | `src/web/src/main.tsx` | exact existing asset |
| `src/web/src/lib/api.ts` | utility/API client | request-response | No existing analog | no analog; add same-origin fetch wrapper |
| `src/web/src/pages/LoginPage.tsx` | component/page | request-response | `src/web/src/App.tsx` starter React pattern | role-match / recommended shadcn |
| `src/web/src/components/AppShell.tsx` | component/layout/navigation | request-response | `src/web/src/App.tsx` starter React pattern | role-match / replace starter |
| `src/web/src/pages/SettingsPage.tsx` | component/page | CRUD | `src/web/src/App.tsx` starter React pattern | role-match / recommended shadcn |
| `src/web/src/pages/AdminUsersPage.tsx` | component/page | CRUD | `src/web/src/App.tsx` starter React pattern | role-match / recommended shadcn |
| `src/web/src/components/ui/*` | shadcn/ui primitives | transform/presentation | No local primitives | no analog; generate official Base UI primitives |
| `src/web/src/components/*.tsx` | shared components | transform/presentation | No existing analog | no analog except existing utility |
| `tests/Server.Tests/*AuthAndUsersTests.cs` | integration test | request-response, database I/O | `tests/Server.Tests/UnitTest1.cs` | role-match / placeholder only |
| `tests/Server.Tests/Fixtures/*` | test fixture | batch, database I/O | `tests/Server.Tests/UnitTest1.cs` | role-match / Testcontainers recommendation |
| `deploy/Dockerfile` or ACA config | deployment/config | file I/O/build | `deploy/Dockerfile` | exact existing asset (validate, do not redesign) |

## Pattern Assignments

### `src/Server/Program.cs` (composition root, request-response/startup)

**Status:** Existing scaffold. It is the only reusable backend entry-point asset and must be replaced/expanded.

**Analog:** `src/Server/Program.cs` lines 1-7

**Current pattern:**
```csharp
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

app.Run();
```

**Composition pattern to extend:** keep top-level hosting style, then add EF/Cookie/Data Protection/rate-limiting services and startup migration/seed before `app.Run()`.
```csharp
// Recommended shape, concretely mirroring the existing top-level style:
var builder = WebApplication.CreateBuilder(args);

// Add DbContext, auth/cookie, rate limiting, Data Protection, and endpoint modules here.

var app = builder.Build();

// API route handling and auth must precede static/SPA fallback.
app.UseDefaultFiles();
app.UseStaticFiles();

// app.UseAuthentication();
// app.UseAuthorization();
// app.MapAuthEndpoints();
// app.MapUserEndpoints();

app.MapFallbackToFile("index.html");
app.Run();
```

**Startup constraint:** apply EF migrations, validate required seed secrets, and seed the Admin in a scoped startup block before `app.Run()`. Keep migrations and seeding after `Build()` but before traffic.

**Deployment asset:** `deploy/Dockerfile` lines 1-21 already builds Vite into `src/Server/wwwroot`, publishes `Server`, and runs one `Server.dll`; preserve this pipeline.

---

### `src/Server/Data/ServerDbContext.cs` (EF context, CRUD)

**Status:** No existing EF Core analog. This is a recommended file with real architecture requirements.

**Recommended entity configuration:** use the architecture model and explicit snake_case database names.

**Imports/conventions to copy:**
```csharp
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
```

**Core context shape:**
```csharp
public sealed class ServerDbContext(DbContextOptions<ServerDbContext> options)
    : DbContext(options), IDataProtectionKeyContext
{
    public DbSet<UserAccount> Users => Set<UserAccount>();
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<UserAccount>(entity =>
        {
            entity.ToTable("users");
            entity.HasIndex(x => x.Username).IsUnique();
            entity.HasIndex(x => x.Email).IsUnique();
        });
    }
}
```

**Schema conventions:** `id`, `username`, `email`, `password_hash`, `role`, `cpu_cap_millis`, `ram_cap_mb`, `is_disabled`, `security_stamp`, `cap_enforce_at`; CPU integer millicores, RAM integer MB.

**Error handling:** unique username/email violations should become `409` or field-aware validation, not raw EF exceptions. Database seed races should be handled by a unique constraint and limited startup retry/transaction logic.

---

### `src/Server/Models/UserAccount.cs` (entity/model)

**Status:** No existing model analog; build to satisfy R1-R3 and later security-stamp integration.

**Recommended minimum model:**
```csharp
public sealed class UserAccount
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public required string Username { get; set; }
    public required string Email { get; set; }
    public required string PasswordHash { get; set; }
    public required string Role { get; set; } // "Admin" or "StandardUser"
    public int CpuCapMillis { get; set; }
    public int RamCapMb { get; set; }
    public bool IsDisabled { get; set; }
    public string SecurityStamp { get; set; } = Guid.NewGuid().ToString("N");
    public DateTimeOffset? CapEnforceAt { get; set; }
}
```

**C# conventions:** PascalCase types/properties; camelCase locals/parameters. Use `Guid` or `long` consistently for identity; do not expose password hashes in any DTO/UI response.

---

### `src/Server/Features/Auth/AuthEndpoints.cs` (minimal API controller, request-response)

**Status:** Reserved slice exists only as `.gitkeep`; no executable analog. Copy composition/error conventions from `src/Server/Program.cs`, not ASP.NET Identity.

**Auth endpoints:** `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/me`.

**Required cookie pattern:**
- `HttpOnly = true`
- `SecurePolicy = Always`
- `SameSite = Strict`
- Add `ClaimTypes.NameIdentifier`, username, role, and `security_stamp`
- Authenticate via `PasswordHasher<UserAccount>`
- Login `401` and login `429` both return only generic UI-compatible copy
- Protect `/api/me` and logout with authorization
- API routes return explicit JSON `401`/`403`; do not use framework redirects to `/login`

**Per-request authorization pattern:** resolve the current account from `ClaimTypes.NameIdentifier`; reject missing/deleted/disabled users and mismatched `security_stamp` before endpoint execution. This is an authorization requirement, not an optional cookie setting.

**Validation pattern:** normalize username input consistently, verify one constant generic result for invalid username/password/rate limit, and never log password values or request bodies.

---

### `src/Server/Features/Auth/AuthSeeder.cs` (startup service, batch/transaction)

**Status:** No runtime analog. The startup migration/seed belongs in this reserved vertical slice.

**Seed rules:**
```csharp
// At startup:
// 1. Apply EF Core migrations.
// 2. Resolve ADMIN_USERNAME, ADMIN_PASSWORD, and ADMIN_EMAIL.
// 3. If no Admin exists, begin an atomic transaction.
// 4. Re-check for an Admin inside the transaction.
// 5. Hash the password with PasswordHasher<UserAccount>.
// 6. Insert the Admin; never re-hash/reset an existing Admin on later starts.
```

**Security constraints:** validate all three required secrets, fail startup on missing/invalid values, never re-seed over an existing Admin, and never log credentials or password hashes.

**Data Protection:** configure EF Data Protection persistence with `PersistKeysToDbContext<ServerDbContext>()`; migrations must create `data_protection_keys` before seed/cookie use.

---

### `src/Server/Features/Users/UserEndpoints.cs` (minimal API controller, CRUD)

**Status:** Reserved slice only. Implement the API surface without containers or R18 in this phase.

**Endpoints:** `PUT /api/me/email`, `GET /api/admin/users`, `POST /api/admin/users`, `PATCH /api/admin/users/{id}`, `DELETE /api/admin/users/{id}`.

**Authorization:** every endpoint requires authentication; admin collection/mutations require an Admin role policy. `GET /api/me` is available to both roles. Admin account itself must never be returned as a manageable Standard User or permit container actions.

**Validation:** required username/password/email/caps for create; email required and valid for Settings/create; duplicate username/email as explicit conflict/field errors; CPU and RAM caps are positive integer values (`500` millicores and integer MB at the API/model boundary).

**Save response pattern:** return sanitized account DTOs only; never return password hash, security stamp, or secret fields.

---

### `src/Server/Features/Users/UserStore.cs` (service/repository, CRUD)

**Status:** No existing analog. Keep EF operations in this feature slice rather than scattering them through endpoint lambdas.

**Core transaction patterns:**
- Settings email update: load current user under auth, validate normalized email, update `Email`, save.
- Create: validate uniqueness, hash password, set default Admin/Standard role, initialize disabled false, stamp, CPU/RAM caps.
- Patch caps: load Standard User only, update integer caps, rotate `SecurityStamp` only if policy requires it (cap updates do not necessarily require session logout).
- Disable: set `IsDisabled = true`, rotate `SecurityStamp`, save, and prepare for later container stop/reconciliation by future phases.
- Delete: delete only a Standard User, never Admin; transaction boundaries will become container teardown integration in Phase 2.

**R3/R2 integration boundary:** Phase 1 must invalidate active sessions and block login immediately through `is_disabled` and `security_stamp`. Container stop/removal belongs to Phase 2 and must not be falsely implemented as Docker behavior here.

---

### `src/web/src/App.tsx` (root app/shell, page routing)

**Status:** Existing Vite starter must be replaced; it is not reusable presentation code.

**Existing bootstrap analog:**
```tsx
import { useState } from 'react'
import './App.css'
```

**Pattern to replace it with:** keep React function component/default export, add same-origin API session loading, route state, and role-aware shell:
```tsx
function App() {
  // 1. Load GET /api/me.
  // 2. Render LoginPage while unauthenticated.
  // 3. Render AppShell for authenticated users.
  // 4. Resolve Settings or AdminUsers by local route/navigation state.
  // 5. On logout, clear app session state and render LoginPage.
}

export default App
```

**Routing constraint:** `MapFallbackToFile("index.html")` on the backend must serve direct `/login`, `/settings`, and `/account-administration` refreshes. The UI should normalize API `401` to Login and `403` to an authorization-safe view, never raw server JSON.

---

### `src/web/src/main.tsx` (React bootstrap)

**Status:** Existing reusable asset; preserve root mount and strict mode.

**Analog:** `src/web/src/main.tsx` lines 1-11
```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

**Reuse:** keep this mount and replace only `App.tsx`/supporting modules. No router library is currently required; direct SPA route state plus ASP.NET fallback is sufficient for Phase 1.

---

### `src/web/src/lib/api.ts` (same-origin API client)

**Status:** No existing analog; recommended wrapper.

**Core pattern:**
```ts
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })

  if (response.status === 401) {
    throw new ApiError('unauthenticated', 401)
  }
  if (response.status === 403) {
    throw new ApiError('forbidden', 403)
  }
  if (!response.ok) {
    throw new ApiError('request_failed', response.status)
  }
  return response.status === 204 ? undefined as T : await response.json()
}
```

**No CORS:** same origin means relative `/api/...` URLs only. Preserve server validation details where the UI contract asks for adjacent field errors, but normalize login `401`/`429` to one exact string.

---

### `src/web/src/pages/LoginPage.tsx` (UI page, request-response)

**Status:** New page; no local primitive or page analog exists. Follow the approved UI contract exactly.

**Required layout pattern:** full-width form on the page canvas, username then password, inline password-associated generic error, full-width Sign in action.

**Interaction pattern:**
```tsx
// Preserve submission state in the page:
// isSubmitting disables username, password, and Sign in.
// Show an in-button spinner and accessible "Signing in" busy status.
// On 401 or 429 set only: "Invalid username or password."
// Re-enable fields after the response.
```

**Copy and styling:** 16px body, 600 weights only for labels/section compact text, existing neutral tokens, `--primary` only for Sign in. Use shadcn official Base UI `Input`, `Button`, and `Field` primitives once generated.

**Do not implement:** centered card, split screen, password change, password recovery, retry-later copy, or separate 401/429 presentation.

---

### `src/web/src/components/AppShell.tsx` (navigation/layout, request-response)

**Status:** New shell; no existing reusable navigation analog.

**Navigation contract:**
- persistent Settings and Log Off for both roles
- Account Administration for Admin only
- server role is authoritative; the hidden link is never authorization
- Log Off performs `POST /api/auth/logout`, then returns to Login
- wide rail, narrow compact visible region above content
- active page uses restrained `--primary` indicator

**Integration:** shell calls `GET /api/me` or consumes the account loaded by `App`; no later container/server navigation items.

---

### `src/web/src/pages/SettingsPage.tsx` (page, CRUD)

**Status:** New page; no existing analog.

**Read-only values:** username, role; CPU and RAM caps for Standard Users only. Admin must not see container/deploy capability or placeholder controls.

**Editable field:** email only. Validate empty as "Email is required." and malformed as "Enter a valid email address." Save via `PUT /api/me/email`.

**State pattern:** skeleton while load, preserve typed email on save failure, success retains page and shows restrained saved confirmation, load error uses "Couldn’t load accounts. Check your connection and try again." only if loading account collection; for account self-load use the UI contract's equivalent load/retry pattern.

---

### `src/web/src/pages/AdminUsersPage.tsx` (page, CRUD)

**Status:** New page; no existing analog.

**Responsibilities:** Admin-only Standard User list, create inline form, cap edit, disable confirmation, delete confirmation.

**Table contract:** username, email, enabled/disabled status, CPU cap (vCPU), RAM cap (MB), row actions. Keep values precise (millicores to 0.5; MB integer) and never silently round.

**Create form:** username, password, email, CPU cap, RAM cap, adjacent validation. Clear password after submission; retain safe values on recoverable failure.

**Destructive confirmation:** exact copy from `01-UI-SPEC.md`; `Keep user` / `Disable user`, and `Keep account` / `Delete user`.

**Empty state:** exact heading "No Standard Users yet." and body "Create a Standard User account to grant dashboard access." Keep Create user visible.

**Error/load states:** account-load failure copy and Try again; save failure copy "Couldn’t save changes. Try again."; duplicate username copy "That username is already in use."

---

### `src/web/src/components/ui/*` (shadcn primitives)

**Status:** No local primitives exist. Official shadcn registry generation is the reusable asset source.

**Inventory result:** 0 components currently installed. Generate only as needed (likely Button, Input, Label/Field, Table, Dialog/AlertDialog, Skeleton, and maybe Card-free layout primitives). Use official Base UI implementations and the existing `components.json` aliases, not hand-built lookalikes.

**Shared utility:** `src/web/src/lib/utils.ts` is tracked and reusable:
```ts
export { cn } from "cn"
```

---

### `tests/Server.Tests/*` (xUnit unit/integration tests)

**Status:** Existing placeholder only. Replace or extend it; no real test framework fixture yet.

**Current analog:** `tests/Server.Tests/UnitTest1.cs`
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

**Recommended test files:**
- `AuthTests.cs`: login success/failure/rate-limit normalization, cookie issuance, logout, security stamp/disabled checks
- `UserAccountTests.cs` or `AdminUserTests.cs`: seed behavior, create/duplicate, email validation, cap update, disable/delete
- `ServerWebApplicationFactory.cs`: `WebApplicationFactory<Program>` plus Testcontainers PostgreSQL
- `TestDataFactory.cs`: create Admin/Standard users with hashed passwords

**Test conventions:** xUnit `[Fact]`/`[Theory]`, async `Task`, `Assert`, `MethodOrScenario_expectedOutcome` names. For integration tests, use real PostgreSQL via Testcontainers and real EF migrations.

**Missing packages:** add `Microsoft.AspNetCore.Mvc.Testing` and `Testcontainers.PostgreSql`; do not mock the PostgreSQL behavior. Frontend test framework is not configured; Phase 1 planning may recommend browser/manual verification until a test runner is explicitly added.

---

### `deploy/Dockerfile` (deployment asset, build/file I/O)

**Status:** Existing tracked, reusable asset. Preserve the multi-stage Node 26 + .NET 10 + ASP.NET runtime pipeline.

**Reusable pattern:**
```dockerfile
FROM node:26-alpine AS web-build
WORKDIR /src

COPY src/web/package.json src/web/package-lock.json ./web/
RUN cd web && npm ci
COPY src/web/ ./web/
RUN cd web && npm run build
```

**Integration:** the Vite build writes `src/Server/wwwroot`; the .NET publish copies the assets and serves the same origin. No extra frontend deployment target or CORS setup.

**ACA Phase 1 readiness:** validate `minReplicas = maxReplicas = 1`, Single active revision, external HTTPS, and runtime secrets `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_EMAIL`, `DATABASE_URL`; do not add R18 secrets or R18 code.

## Shared Patterns

### Cookie Authentication
**Source:** RESEARCH.md + architecture security section
**Apply to:** `AuthEndpoints`, protected endpoints, frontend session handling

```text
Cookie:
  HttpOnly: true
  SecurePolicy: Always
  SameSite: Strict
Claims:
  NameIdentifier
  Username
  Role
  security_stamp
Authorization:
  RequireAuthentication / role policy
  Database check: row exists, IsDisabled false, SecurityStamp matches cookie
API errors:
  401 unauthorized
  403 forbidden
```

### EF Core and PostgreSQL Persistence
**Source:** `ServerDbContext`, RESEARCH.md, architecture data model
**Apply to:** all Phase 1 backend models and mutations

```text
ServerDbContext
  DbSet<UserAccount> Users
  DbSet<DataProtectionKey> DataProtectionKeys
Migrations:
  dotnet ef migrations add Phase1AuthAccounts
  startup Database.MigrateAsync()
Constraints:
  unique username
  unique email
  integer millicores for CPU
  integer MB for RAM
```

### Vertical Feature Slice
**Source:** `src/Server/Features/Auth` and `src/Server/Features/Users` reservations
**Apply to:** all backend Phase 1 implementation

```text
Features/Auth/
  AuthEndpoints.cs
  AuthSeeder.cs
Features/Users/
  UserEndpoints.cs
  UserStore.cs
Data/
  ServerDbContext.cs
Models/
  UserAccount.cs
```

Do not add Identity, a new project, a separate API host, or CORS setup.

### React and shadcn/ui
**Source:** `src/web/components.json`, `src/web/src/index.css`, `src/web/src/lib/utils.ts`
**Apply to:** Login, AppShell, Settings, Admin pages

```tsx
export { cn } from "cn"
```

Use aliases:
- `@/components`
- `@/components/ui`
- `@/lib/utils`
- `@/hooks`

Preserve Geist, neutral light tokens, radius `0.625rem`, Lucide icons, 400/600 font weights, and the existing Tailwind v4 setup.

### UI Error and Loading Pattern
**Source:** `01-UI-SPEC.md`
**Apply to:** all Phase 1 pages

```text
Login:
  "Invalid username or password." below password, 401 and 429 identical

Account load:
  "Couldn’t load accounts. Check your connection and try again."
  Try again

Save:
  "Couldn’t save changes. Try again."

Email:
  "Email is required."
  "Enter a valid email address."

Caps:
  "Enter a positive CPU and memory cap."
  adjacent field-level messages

Duplicate:
  "That username is already in use."
```

### Testing and Verification
**Source:** `tests/Server.Tests/`, `.github/workflows/ci.yml`
**Apply to:** Phase 1 plans

```yaml
# Existing CI already checks:
npm ci
npx tsc --noEmit
npm run build
dotnet restore
dotnet build --no-restore
dotnet test --no-build
Docker image build
```

Add real test dependencies and tests, and ideally add `npm run lint` to CI; frontend tests are not currently configured.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `src/Server/Data/ServerDbContext.cs` | EF context | CRUD/migrations | No EF Core exists in the scaffold |
| `src/Server/Models/UserAccount.cs` | model/entity | CRUD | No existing domain model exists |
| `src/Server/Features/Auth/AuthEndpoints.cs` | auth API | request-response | Auth folder is `.gitkeep` only |
| `src/Server/Features/Auth/AuthSeeder.cs` | startup service | batch/transaction | Seeder not present |
| `src/Server/Features/Users/UserEndpoints.cs` | admin/settings API | request-response/CRUD | Users folder is `.gitkeep` only |
| `src/Server/Features/Users/UserStore.cs` | repository/service | CRUD/transaction | No service/repository pattern exists |
| `src/Server/Migrations/*` | migration | schema I/O | No migrations exist yet |
| `src/web/src/lib/api.ts` | API utility | request-response | No frontend API client exists |
| `src/web/src/pages/*.tsx` | React pages | request-response/CRUD | Starter `App.tsx` only; UI contract is the reference |
| `src/web/src/components/AppShell.tsx` | layout/navigation | UI state | No app shell exists |
| `src/web/src/components/ui/*` | shadcn primitives | presentation | CLI reports zero local primitives |
| `tests/Server.Tests/Fixtures/*` | Testcontainers/fake-host fixtures | database/I/O | Only placeholder test exists |

## Metadata

**Analog search scope:** `.planning/` documents, `AGENTS.md`, `docs/`, `src/Server/`, `src/web/`, `tests/Server.Tests/`, `deploy/Dockerfile`, `.github/workflows/ci.yml`
**Files scanned:** 29 source/config paths plus the required planning and codebase documents
**Pattern extraction date:** 2026-12-22

## PATTERN MAPPING COMPLETE
