# Phase 1: Auth, Navigation & Account Administration - Research

**Researched:** 2026-12-22
**Domain:** ASP.NET Core authentication, EF Core/PostgreSQL persistence, React account UI, Azure Container Apps
**Confidence:** MEDIUM

## Summary

Phase 1 should replace the static `src/Server/Program.cs` host with a vertical-slice ASP.NET Core application containing users, authentication, and startup seeding. Use EF Core/Npgsql for durable account state and a PostgreSQL-backed ASP.NET Data Protection key store. Use ASP.NET Core cookie authentication plus `PasswordHasher<User>`-style password verification without adding ASP.NET Core Identity, keeping the implementation small and retaining the `Admin`/`StandardUser` role as a claim.

The UI is a separate React source project that already builds into `src/Server/wwwroot`. Phase 1 should replace the starter `App.tsx` with login, authenticated shell, Settings, and Admin account views, while keeping the server as the single origin. Account mutations must also change `security_stamp` so existing cookies are rejected promptly; the disabled and deleted paths must reject active users immediately even where later container teardown arrives in Phase 2.

**Primary recommendation:** Implement one EF Core `ServerDbContext`, feature folders `Features/Auth` and `Features/Users`, minimal API endpoints in those slices, a cookie-authenticated shell policy, startup migrations plus transactional Admin seeding, and a React router-like page state in the existing Vite app. Persist Data Protection keys in the same PostgreSQL database.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Use a full-width minimal login form rather than a centered card or split-screen layout.
- **D-02:** Display invalid-credential errors below the password field.
- **D-03:** During login submission, disable the form fields and show a spinner.
- **D-04:** Use the standard generic login error for invalid credentials and rate-limited attempts; do not disclose whether the username or password is wrong and do not expose a separate retry-later message.

### the agent's Discretion
- Server-side login implementation, session lifetime, password validation details, exact error copy within the generic-error constraint, and account/navigation implementation details not changed by the captured login decisions.

### Deferred Ideas (OUT OF SCOPE)
None - discussion stayed within the Phase 1 scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| R1 | Cookie login, generic errors, rate limiting, startup Admin seed | EF user model, PasswordHasher, AddCookie, startup migration/seed transaction |
| R2 | Navigation, Settings, email-only editing, Log Off | Claims-authorized UI shell and `/api/me` and email endpoints |
| R3 | Admin create/update/disable/delete users and caps | Admin-only endpoints, unique username/email validation, security stamps |
</phase_requirements>

## Project Constraints (from copilot-instructions.md)

- Use ASP.NET Core .NET 10, React/Vite/TypeScript/shadcn/ui, EF Core/Npgsql/PostgreSQL, cookie auth, and `PasswordHasher`; one Server, Agent, Contracts, Server.Tests solution with no unrequested projects. [VERIFIED: AGENTS.md:3-5]
- Preserve the login UX in D-01 through D-04 exactly, including generic rate-limit handling. [VERIFIED: 01-CONTEXT.md:14-20]
- No Docker privileged mode, host networking, volumes, Wake-on-LAN, offline action queueing, recovery emails, or crash auto-restart in this phase or project scope. [VERIFIED: AGENTS.md:7-11]
- Azure Container Apps: exactly one replica, `minReplicas = maxReplicas = 1`, Single active revision, external HTTPS, runtime secrets. [VERIFIED: AGENTS.md:11]

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Login, logout, role claims | API / Backend | Browser | Password and session validation must stay server-side |
| Account persistence | Database / Storage | API / Backend | Durable users, caps, stamps, and unique constraints |
| Password verification/seeding | API / Backend | Database / Storage | Password hashing and seed transaction belong to startup/auth |
| Data Protection key ring | Database / Storage | API / Backend | Cookies and future encrypted env values survive redeploy |
| Navigation/Settings/Admin UI | Browser / Client | API / Backend | Rendering and interaction; server remains authorization authority |
| Static SPA + API hosting | Frontend Server (ASP.NET) | — | Preserve same-origin deployment |
| Container Apps readiness | CDN / External ingress | API / Backend | HTTPS, replica mode, and secret provisioning are platform concerns |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `Microsoft.EntityFrameworkCore` | 10.0.16 | EF Core ORM/migrations | Matches .NET 10 target and locked stack |
| `Npgsql.EntityFrameworkCore.PostgreSQL` | 10.0.4 | PostgreSQL provider | Official EF Core provider for Neon/PostgreSQL |
| `Microsoft.EntityFrameworkCore.Design` | 10.0.16 | Migration tooling | Required by `dotnet ef` migration generation |
| `Microsoft.AspNetCore.DataProtection.EntityFrameworkCore` | 10.0.16 | Persist Data Protection key XML in EF | Durable key ring across single-replica restarts |
| `Testcontainers.PostgreSql` | 4.17.0 | Real PostgreSQL integration tests | Locked testing strategy |
| `Microsoft.AspNetCore.Mvc.Testing` | 10.0.16 | In-process HTTP integration host | Test cookie auth and authorization endpoints |

**Installation:**
```bash
dotnet add src/Server/Server.csproj package Npgsql.EntityFrameworkCore.PostgreSQL --version 10.0.4
dotnet add src/Server/Server.csproj package Microsoft.EntityFrameworkCore.Design --version 10.0.16
dotnet add src/Server/Server.csproj package Microsoft.AspNetCore.DataProtection.EntityFrameworkCore --version 10.0.16
dotnet tool install --global dotnet-ef --version 10.0.16
dotnet add tests/Server.Tests/Server.Tests.csproj package Testcontainers.PostgreSql --version 4.17.0
dotnet add tests/Server.Tests/Server.Tests.csproj package Microsoft.AspNetCore.Mvc.Testing --version 10.0.16
```

**Version verification:** Stable versions above were verified from the NuGet V3 flat-container index on 2026-12-22. The repository currently targets .NET 10 and SDK `10.0.401` [VERIFIED: src/Server/Server.csproj:7-10; local SDK probe].

## Package Legitimacy Audit

The GSD NuGet legitimacy seam is unavailable because it supports only npm, PyPI, and crates; package names and versions were instead checked through NuGet's official flat-container API.

| Package | Registry | Source | Verdict | Disposition |
|---------|----------|--------|---------|-------------|
| `Npgsql.EntityFrameworkCore.PostgreSQL` | NuGet | `www.nuget.org/packages/Npgsql.EntityFrameworkCore.PostgreSQL` | OK | Approved |
| `Microsoft.AspNetCore.DataProtection.EntityFrameworkCore` | NuGet | Official Microsoft ASP.NET package | OK | Approved |
| `Microsoft.EntityFrameworkCore.Design` | NuGet | Official Microsoft EF Core package | OK | Approved |
| `Testcontainers.PostgreSql` | NuGet | Official Testcontainers package | OK | Approved |
| `Microsoft.AspNetCore.Mvc.Testing` | NuGet | Official Microsoft ASP.NET package | OK | Approved |
| `vitest` | npm | Official npm package for Vitest | OK | Approved |
| `@testing-library/react` | npm | Official React Testing Library package | OK | Approved |
| `jsdom` | npm | Official jsdom package for browser-like test DOM | OK | Approved |

**Packages removed due to SLOP verdict:** none
**Packages flagged as suspicious SUS:** none

## Architecture Patterns

### Recommended Project Structure

```text
src/Server/
├── Program.cs
├── Data/
│   └── ServerDbContext.cs
├── Features/
│   ├── Auth/
│   │   ├── AuthEndpoints.cs
│   │   └── AuthSeeder.cs
│   └── Users/
│       ├── UserEndpoints.cs
│       └── UserStore.cs
└── Models/
    └── UserAccount.cs
src/web/src/
├── App.tsx
├── main.tsx
├── components/
│   └── ui/
├── lib/
└── pages/
```

File names are recommendations within existing PascalCase vertical-slice conventions [VERIFIED: .planning/codebase/CONVENTIONS.md].

### Pattern 1: Cookie Authentication Without Identity

**What:** Configure a cookie scheme, add role claims, and return JSON status values from minimal API endpoints. Use `IPasswordHasher<UserAccount>` or `PasswordHasher<UserAccount>` with the actual account entity; verify hashes without exposing account existence differences.

**Why:** The project explicitly excludes ASP.NET Core Identity and calls for `PasswordHasher` directly [CITED: docs/ARCHITECTURE.md:14]. Microsoft documents cookie auth without Identity for this integration pattern [CITED: https://learn.microsoft.com/en-us/aspnet/core/security/authentication/cookie].

**Required configuration:**
- `LoginPath = "/login"` is not enough for SPA/API: configure cookie redirects explicitly for browser navigation or keep the `/api` endpoints 401 and SPA-render a login state.
- Set `HttpOnly = true`, `SecurePolicy = Always`, `SameSite = Strict`, `SlidingExpiration = true` or false based on the planner's discretion.
- Add `RequireAuthorization` to authenticated API routes and role policies `Admin` and `StandardUser`.
- Because cookie auth on API endpoints changed in ASP.NET Core 10, do not rely on framework redirects for known API routes; implement explicit `401`/`403` responses [CITED: Microsoft Learn cookie authentication page, updated 2026-12-04].

### Pattern 2: Startup Admin Seed and Migration

**What:** At startup, apply migrations, start a database scope, and atomically ensure an Admin exists. Read `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_EMAIL`; validate secrets; hash the password only when inserting.

**Pitfall:** Do not re-hash or reset an existing Admin password on every restart. Only seed when no Admin row exists. Also avoid seeding under a race: unique username plus an atomic `AnyAsync`/insert transaction is required [ASSUMED].

**User model minimum:** `Id`, unique `Username`, `Email`, `PasswordHash`, `Role`, `CpuCapMillis`, `RamCapMb`, `IsDisabled`, `SecurityStamp`, and nullable `CapEnforceAt`. These snake-case database concepts are from the architecture model [VERIFIED: docs/ARCHITECTURE.md:58].

### Pattern 3: Per-Request Security Stamp Enforcement

**What:** Add an authorization policy or endpoint filter that loads the current user's row by `ClaimTypes.NameIdentifier`, rejects disabled/deleted users, and verifies the cookie `security_stamp` claim against the database. Rotate the stamp on disable, delete, password-changing operations, and security-sensitive updates.

**Why:** `is_disabled` and `security_stamp` are explicitly locked for immediate session invalidation [VERIFIED: docs/ARCHITECTURE.md:160]. An expired cookie is not sufficient; enforcement must run on protected endpoints.

### Pattern 4: PostgreSQL Data Protection Persistence

**What:** Add EF Core Data Protection storage and call `PersistKeysToDbContext<ServerDbContext>()` on the `IDataProtectionBuilder`. Add `DataProtectionKeys` as an entity/set or let the official EF provider manage its standard model. Verify migrations create the `data_protection_keys` table before startup seeding and encryption use.

**Important:** The official key provider warning says explicitly configured persistence must also be paired with at-rest key protection in production; the project currently declares the key ring unencrypted in PostgreSQL [CITED: Microsoft Learn key-storage-providers, 2026-12-04; VERIFIED: docs/ARCHITECTURE.md:66]. Azure-managed key protection is an unresolved deployment question, not a reason to skip the PostgreSQL key provider.

### Pattern 5: SPA Routing and Login UX

**What:** Use `MapFallbackToFile("index.html")` after API endpoints. The login page is a full-width minimal form, with username above password and the generic error immediately below the password field. During submit disable both fields and submit control and show a spinner in the submit control. Do not display account enumeration or separate rate-limit copy.

**Example behavior:**
```tsx
// Generic text is duplicated by both invalid credentials and rate limiting.
const loginError = "Invalid username or password."
```

The exact copy may remain discretionary under D-04. `401` and `429` responses must be normalized to the same UI string.

### Anti-Patterns to Avoid
- **ASP.NET Identity in this phase:** It adds migration, UI, and package surface not required by R1-R3.
- **Trusting stale role/stamp claims alone:** Re-check database disabled state and stamp on every protected request.
- **Redirecting API calls to login:** In ASP.NET Core 10 use explicit JSON `401`/`403` behavior for `/api/*` and let React route to login.
- **Seeding plaintext passwords:** Hash only with `PasswordHasher<UserAccount>` and never log password request bodies.
- **Local Data Protection key storage:** Ephemeral container filesystem invalidates cookies or future encrypted values after redeploy.
- **Using `Pending` for account lifecycle:** There is no container lifecycle in Phase 1; do not create placeholder container records.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Password storage and verification | Custom SHA hashing | ASP.NET Core `PasswordHasher<T>` | Correct work factor, format, and version upgrade behavior |
| Cookie encryption/signing | Custom token/JWT | ASP.NET Core cookie authentication | Data Protection and secure cookie policy handled centrally |
| Key-ring persistence | File in container volume | `Microsoft.AspNetCore.DataProtection.EntityFrameworkCore` | Survives restarts and is shared by the same database |
| Login throttling | `ConcurrentDictionary` best-effort | ASP.NET Core built-in rate limiting middleware | Endpoint policy and standardized `429` handling |
| PostgreSQL migrations | `EnsureCreatedAsync` | EF Core migrations | Predictable schema and Testcontainers parity |
| Email validation | Regex alone | DataAnnotations plus server normalization | `MailAddress`/validation plus database/UI checks |

## Common Pitfalls

### Pitfall 1: SPA navigation falls through to an API 404
**What goes wrong:** Vite routes and direct `/settings` loads are not served.
**Why it happens:** Only `UseStaticFiles` is configured.
**How to avoid:** Add `MapFallbackToFile("index.html")` after static assets and API endpoint mappings. Keep login and API route precedence above fallback.
**Warning signs:** Direct URL and refresh return 404 or ASP.NET JSON pages.

### Pitfall 2: Secure cookies fail behind Azure ingress
**What goes wrong:** Cookies are not marked as HTTPS cookies or IP rate-limit partitions see proxy addresses.
**Why it happens:** TLS terminates at Container Apps before ASP.NET receives the request.
**How to avoid:** Configure `ForwardedHeaders` and trust Azure's forwarded headers appropriately, and set cookie `SecurePolicy.Always` while external ingress is HTTPS.
**Warning signs:** Browser login works at ACA but cookie disappears after redirect.

### Pitfall 3: Migration runs concurrently or after app traffic
**What goes wrong:** Startup race or serving endpoints before the schema exists.
**Why it happens:** Migrations run after `Build` or multiple startup operations overlap.
**How to avoid:** Apply migrations before `app.Run()` and before the seed service; support Neon cold-start retry without exposing partial startup.
**Warning signs:** `relation users does not exist` on first login.

### Pitfall 4: Disable/delete leaves a live cookie
**What goes wrong:** User remains usable until cookie expiry.
**Why it happens:** Authorization trusts a stale role claim only.
**How to avoid:** Update `is_disabled` and rotate `security_stamp`; verify DB state in a scoped authorization policy on every protected endpoint.
**Warning signs:** Disabled user can call `/api/me` or settings.

### Pitfall 5: Admin seed is nondeterministic
**What goes wrong:** Startup creates duplicate or overwrites Admin data.
**Why it happens:** Race or repeated unguarded `AddAsync`.
**How to avoid:** Unique username constraint, one startup scope, and a transaction; only insert when no `Admin` row exists.
**Warning signs:** Startup succeeds with one Admin locally and fails in Neon with duplicate key.

### Pitfall 6: Generic login error leaks timing or state
**What goes wrong:** UI or status differs for unknown and wrong-password cases.
**Why it happens:** Separate branches return details or timing-based differences.
**How to avoid:** Same generic message and similar response shape for unknown username, wrong password, disabled account, and rate limit. Do not expose whether a user exists.
**Warning signs:** Distinct UI text or HTTP behavior for invalid users.

## Code Examples

### Cookie Registration Pattern

```csharp
builder.Services
  .AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
  .AddCookie(options =>
  {
    options.Cookie.HttpOnly = true;
    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
    options.Cookie.SameSite = SameSiteMode.Strict;
  });

builder.Services.AddAuthorization();
builder.Services.AddRateLimiter();

var app = builder.Build();
app.UseForwardedHeaders();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
```

This is the official cookie setup shape, adapted to cookie policy and API authorization [CITED: Microsoft Learn cookie-authentication page].

### Password Hash/Verify Pattern

```csharp
var hasher = new PasswordHasher<UserAccount>();
account.PasswordHash = hasher.HashPassword(account, password);
var result = hasher.VerifyHashedPassword(account, account.PasswordHash, password);
```

Use the framework implementation for password work factor and format; no custom algorithm is needed [ASSUMED].

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| ASP.NET Core Identity for every account table | Cookie auth + `PasswordHasher<T>` without Identity | ASP.NET Core 10 | Fits the small custom schema |
| ASP.NET Core 10 API cookie redirects | API endpoints require explicit `401`/`403` handling | ASP.NET Core 10 | React must handle auth without server redirects |
| Container-local Data Protection keys | PostgreSQL/EF key repository | Key provider availability | Durable cookies and future env encryption |
| `EnsureCreatedAsync` for deployments | EF migrations plus startup migration | Standard EF practice | Repeatable Neon/PostgreSQL schema |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | A scoped `PasswordHasher<UserAccount>` instance may be constructed or injected in the feature slice. | Standard Stack / PasswordHasher | Incorrect registration or usage can complicate implementation, but behavior remains framework-standard |
| A2 | Startup `IsAdmin` seeding can use `Admin` and `StandardUser` role strings; exact enum names remain implementation discretion. | Startup seed | DB and claims may need coordinated migration/type changes |

## Resolved Decisions

1. **Azure at-rest Data Protection key protection**
   - Resolved for R1-R3: application-managed Data Protection keys persist in the application PostgreSQL `data_protection_keys` table through `PersistKeysToDbContext<ServerDbContext>()`.
   - The database/Neon connection is the at-rest protection boundary for Phase 1. Do not add Azure-only key vault assumptions or deployment requirements to R1-R3.
   - Application-level encryption for environment-variable secret values is deferred to a later phase. Phase 1 continues to source runtime bootstrap/database values from ACA runtime secret references and does not invent Azure key-encryption behavior.

2. **Cookie lifetime**
   - Resolved in project context: use a session cookie with no explicit absolute or rolling expiration; the browser ends it on session close.
   - Immediate invalidation remains authoritative through the database-backed security stamp, disabled/deleted account checks, and logout. Do not add a separate absolute lifetime assumption unless a later decision changes it.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| .NET SDK | Backend build/tests | ✓ | 10.0.401 | — |
| Node.js | SPA build | ✓ | v24.19.0; Docker/CI uses 26 | Node 26 unavailable locally but Docker build or CI can verify |
| npm | Frontend dependencies | ✓ | 11.17.0 | — |
| Docker | Docker build/Testcontainers | ✓ | 29.7.1 | Local-only Docker unavailable on a future runner; Testcontainers needs Docker |
| PostgreSQL CLI | Optional local probe | ✗ | — | Testcontainers or Neon for integration |

**Missing dependencies with no fallback:** Azure CLI and an Azure Container Apps environment were not available in the research environment. They block deployment execution, not code planning or local build validation.

**Missing dependencies with fallback:** Local PostgreSQL is absent; use Testcontainers for integration tests and Neon `DATABASE_URL` for deployment smoke tests.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | xUnit 2.9.3 / Microsoft.NET.Test.Sdk 17.14.1 |
| Config file | `tests/Server.Tests/Server.Tests.csproj` |
| Quick run command | `dotnet test tests/Server.Tests/Server.Tests.csproj --filter "FullyQualifiedName~Auth"` |
| Full suite command | `dotnet test ServerWatch.slnx` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| R1 | Login generic response and disabled login block | Integration | `dotnet test ... --filter FullyQualifiedName~AuthEndpointTests` | ❌ Wave 0 |
| R1 | Startup creates one hashed Admin from secrets | Integration | `dotnet test ... --filter FullyQualifiedName~AdminSeedTests` | ❌ Wave 0 |
| R1 | Login rate limiting returns the same generic UI-visible result | Integration | `dotnet test ... --filter FullyQualifiedName~LoginRateLimitTests` | ❌ Wave 0 |
| R2 | `/api/me` and email update honor authentication | Integration | `dotnet test ... --filter FullyQualifiedName~SettingsTests` | ❌ Wave 0 |
| R2 | Malformed/empty email is rejected | Unit/integration | `dotnet test ... --filter FullyQualifiedName~SettingsTests` | ❌ Wave 0 |
| R2 | Log Off removes auth cookie | Integration | `dotnet test ... --filter FullyQualifiedName~LogoutTests` | ❌ Wave 0 |
| R3 | Admin can create and validate duplicate usernames/emails | Integration | `dotnet test ... --filter FullyQualifiedName~UserAdminTests` | ❌ Wave 0 |
| R3 | Disable rotates stamp and blocks login/current endpoints | Integration | `dotnet test ... --filter FullyQualifiedName~DisableTests` | ❌ Wave 0 |
| R3 | Delete removes account and no Admin can be deleted | Integration | `dotnet test ... --filter FullyQualifiedName~DeleteTests` | ❌ Wave 0 |
| R3 | Standard User cannot call Admin endpoints | Integration | `dotnet test ... --filter FullyQualifiedName~AuthorizationTests` | ❌ Wave 0 |

### Sampling Rate

- **Per task commit:** `dotnet test tests/Server.Tests/Server.Tests.csproj --no-build` after a backend build.
- **Per wave merge:** `dotnet test ServerWatch.slnx`, `npm ci && npm run build` from `src/web`, and `docker build -f deploy/Dockerfile .`.
- **Phase gate:** Full suite and Docker build green before `/gsd-verify-work`.

### Wave 0 Gaps

- [ ] Add `Testcontainers.PostgreSql` and `Microsoft.AspNetCore.Mvc.Testing` packages.
- [ ] Add a test `ServerWebApplicationFactory` fixture with a Testcontainers PostgreSQL database and Data Protection test configuration.
- [ ] Add `AuthEndpointTests`, `AdminSeedTests`, `SettingsTests`, `UserAdminTests`, `AuthorizationTests`, `DisableTests`, and `DeleteTests`.
- [ ] Add frontend test infrastructure or at minimum Vitest/React Testing Library for the login and disabled-submit behavior.
- [ ] Update CI to run `npm run lint` and the frontend tests once added.

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | Yes | `PasswordHasher<T>`, generic login response, rate limiting |
| V3 Session Management | Yes | Secure cookie, HttpOnly, Strict SameSite, security stamp |
| V4 Access Control | Yes | Admin role policy, Standard User isolation, server-side authorization |
| V5 Input Validation | Yes | EF constraints, DataAnnotations, bounded positive caps, normalized email |
| V6 Cryptography | Yes | Framework password hashing and Data Protection; no hand-rolled crypto |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Username/password enumeration | Information Disclosure | Identical login response for invalid credentials, disabled accounts, and rate limits |
| Cookie theft | Spoofing | `HttpOnly`, `Secure`, `SameSite=Strict`, rotate stamp on account changes |
| Privilege escalation | Elevation of Privilege | Server-side role claims plus database-backed authorization checks |
| Brute force login | Denial of Service | ASP.NET Core endpoint rate limiting; one-replica consistent counters |
| Duplicate usernames/emails/caps | Tampering | DB unique constraints and server validation |
| Password or request body leakage | Information Disclosure | Never log request bodies or password fields |

## File-Level Implementation Guidance

- `src/Server/Program.cs`: register DbContext, Npgsql, Data Protection EF storage, authentication, authorization, forward headers, rate limiting, feature endpoint mappings, migrations, seed, static files, and SPA fallback. [VERIFIED: src/Server/Program.cs:1-7]
- `src/Server/Features/Auth/`: login, logout, `/api/me`, security-stamp filter, startup `Admin` seed, and generic login/rate-limit response mapping.
- `src/Server/Features/Users/`: email update, Admin-only list/create/update-caps/disable/delete endpoints, and validation.
- `src/Server/Data/ServerDbContext.cs`: model the user entity, unique username/email indexes, role enum/constraint, password hash, stamps, and database Data Protection entities.
- `src/web/src/App.tsx`: replace starter screen with app shell/routing and login state.
- `src/web/src/main.tsx`: keep React root mount; add shared provider/client setup if required.
- `src/web/src/components/`: add navigation, Settings, and account administration components; use existing shadcn/ui primitives under `components/ui`.
- `deploy/Dockerfile`: retain multi-stage build; ensure the web build reaches `src/Server/wwwroot` before publish. [VERIFIED: deploy/Dockerfile:1-22]
- `.github/workflows/ci.yml`: add lint and real test coverage after test infrastructure exists; preserve Docker build validation.
- `tests/Server.Tests/`: replace placeholder test with database, auth, authorization, and seed tests.
- No `src/Contracts` changes are required for R1-R3 unless account DTOs are intentionally shared later; Phase 1 can keep HTTP DTOs inside `Server`.

## Sources

### Primary (HIGH confidence)
- Microsoft Learn: [Cookie authentication without Identity](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/cookie) — ASP.NET Core 10 cookie setup and API behavior
- Microsoft Learn: [Key storage providers](https://learn.microsoft.com/en-us/aspnet/core/security/data-protection/implementation/key-storage-providers) — explicit key persistence behavior
- Microsoft Learn: [Rate limiting middleware](https://learn.microsoft.com/en-us/aspnet/core/performance/rate-limit) — endpoint policies and in-memory counter scope
- Microsoft Learn: [Getting Started with EF Core](https://learn.microsoft.com/en-us/ef/core/get-started/overview/first-app) — migrations and EF model setup
- Microsoft Learn: [Azure Container Apps revisions](https://learn.microsoft.com/en-us/azure/container-apps/revisions) — single/multiple active revision behavior
- NuGet V3 flat-container API — official package existence and stable versions

### Secondary (MEDIUM confidence)
- Repository `docs/PRD.md`, `docs/ARCHITECTURE.md`, `AGENTS.md`, CONTEXT.md, and `.planning/codebase/*` — authoritative project constraints and implementation map

### Tertiary (LOW confidence)
- None. Library usage details not available from this session are marked `[ASSUMED]` in the Assumptions Log.

## Metadata

**Confidence breakdown:**
- Standard stack: MEDIUM - NuGet versions were verified; Context7 provider yielded MEDIUM tier
- Architecture: HIGH - Directly governed by the repository's authoritative artifacts
- Pitfalls: MEDIUM - Official docs plus repository concerns map

**Research date:** 2026-12-22
**Valid until:** 2027-01-21
