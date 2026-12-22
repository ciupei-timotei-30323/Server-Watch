---
last_mapped_commit: 89bb8e61bd39e29e816a84018e760feae9c361ed
last_mapped_at: 2026-12-22
---
# Testing Patterns

**Analysis Date:** 2026-12-22

## Test Framework

**Runner:**
- **Backend:** xUnit `2.9.3` with `xunit.runner.visualstudio` `3.1.4` and `Microsoft.NET.Test.Sdk` `17.14.1`, configured in `tests/Server.Tests/Server.Tests.csproj` (targeting `net10.0`).
- **Frontend:** Not configured yet. `src/web/package.json` contains no test runner (no Vitest, Jest, or Playwright) and no `test` script.
- **CI runner:** `.github/workflows/ci.yml` executes `dotnet restore`, `dotnet build --no-restore`, and `dotnet test --no-build` on `ubuntu-latest` with .NET `10.0.x` (alongside frontend `npm ci`, `npx tsc --noEmit`, `npm run build`, and Docker image build verification).

**Assertion Library:**
- xUnit built-in `Assert` (`<Using Include="Xunit" />` global using in `tests/Server.Tests/Server.Tests.csproj`).

**Run Commands:**
```bash
dotnet test                                             # Run all .NET tests
dotnet test --no-build                                  # Run built tests (matches CI)
dotnet test --collect:"XPlat Code Coverage"             # Collect Coverlet coverage into TestResults/
dotnet watch --project tests/Server.Tests test          # Watch mode for .NET tests
cd src/web && npm run typecheck                         # Frontend TypeScript check (tsc --noEmit)
cd src/web && npm run lint                              # Frontend Oxlint check (not yet in CI)
```

## Test File Organization

**Location:**
- **Backend:** Separate test project under `tests/Server.Tests/`, referenced by `ServerWatch.slnx` under the `/tests/` solution folder.
- **Frontend:** No test directory or test files exist in `src/web/`.

**Naming:**
- Place test classes inside `namespace Server.Tests;`.
- Name test classes `*Tests` (e.g., `PlaceholderTests`).
- Rename `tests/Server.Tests/UnitTest1.cs` or add new feature-aligned files (e.g., `*Tests.cs`) as real tests are introduced.

**Structure:**
```
tests/
└── Server.Tests/
    ├── Server.Tests.csproj   # References src/Server/Server.csproj; IsPackable=false
    └── UnitTest1.cs          # Currently holds PlaceholderTests
```

## Test Structure

**Suite Organization:**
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

**Patterns:**
- **Setup pattern:** None established yet (only one `[Fact]` placeholder exists in `tests/Server.Tests/UnitTest1.cs`).
- **Teardown pattern:** Not detected. Use `IAsyncLifetime` / `IDisposable` once database or fake-agent fixtures are introduced.
- **Assertion pattern:** Use xUnit `Assert.*` directly via the global `<Using Include="Xunit" />` configured in `tests/Server.Tests/Server.Tests.csproj`.
- **Naming convention:** `MethodOrScenario_expectedOutcome` (e.g., `Placeholder_passes`).
- **Project references:** `tests/Server.Tests/Server.Tests.csproj` currently references `src/Server/Server.csproj` (which transitively references `src/Contracts/Contracts.csproj`). It does not currently reference `src/Agent/Agent.csproj`.

## Mocking

**Framework:** Not installed yet. `tests/Server.Tests/Server.Tests.csproj` has no mocking package (no Moq, NSubstitute, or FakeItEasy) and no `Testcontainers` package yet.

**Patterns:**
- No mocking patterns exist in the codebase yet.

**What to Mock (per `docs/ARCHITECTURE.md` section 12):**
- Replace the physical SignalR agent with a fake agent for integration tests covering reconciliation, lifecycle events, and offline `409` handling.
- Mock or stub external HTTP services (Brevo transactional email API, Cloudflare API) so tests do not send real emails or mutate DNS.

**What NOT to Mock (per `docs/ARCHITECTURE.md` section 12):**
- Use real PostgreSQL via Testcontainers (once added) for integration tests involving EF Core migrations, `pg_advisory_xact_lock` concurrency, user isolation (`owner_id` filtering), and container state reconciliation.

## Fixtures and Factories

**Test Data:**
- Not yet implemented. Only `tests/Server.Tests/UnitTest1.cs` exists with `Assert.True(true)`.

**Location:**
- Place shared fixtures and fake-agent harnesses inside `tests/Server.Tests/` (do not add extra test projects, per `AGENTS.md`).

## Coverage

**Requirements:** None enforced. Neither `tests/Server.Tests/Server.Tests.csproj` nor `.github/workflows/ci.yml` configures coverage thresholds or fails builds on low coverage.

**Collector:** `coverlet.collector` `6.0.4` is installed in `tests/Server.Tests/Server.Tests.csproj`. `.gitignore` ignores `TestResults/` and `coverage/`.

**View Coverage:**
```bash
dotnet test --collect:"XPlat Code Coverage"
```
Output is written as Cobertura XML under `tests/Server.Tests/TestResults/<run-id>/coverage.cobertura.xml`. No report generator (such as ReportGenerator) is configured.

## Test Types

**Current state:** Only a single smoke placeholder test exists (`tests/Server.Tests/UnitTest1.cs`).

**Planned strategy (defined in `docs/ARCHITECTURE.md` section 12):**
- **Unit Tests (`tests/Server.Tests/`):**
  - Admission checks (`userFree` and `serverFree` including the `0.5 vCPU` / `1024 MB` OS reserve and `Pending` + `Running` reservation rules)
  - Deterministic scheduler placement (online servers only, both limits fit, highest free RAM, tie-break by lowest server id)
  - R13 cap-reduction selection (newest running containers stopped first after 5-minute grace period)
  - R5 resume ordering (oldest-started first, skipping disabled owners and containers failing admission)
- **Integration Tests (`tests/Server.Tests/`):**
  - Authorization and user isolation (R6: `403` on cross-user access; Admin-only endpoints)
  - Agent reconnection and `Hello` reconciliation (same `boot_id` → `Crashed` + one R15 email; new `boot_id` → `Stopped` with no crash email)
  - Offline continuity (R16: `409` when agent disconnected; no action queuing)
  - Harness: fake SignalR agent + Testcontainers PostgreSQL (packages not yet added to `tests/Server.Tests/Server.Tests.csproj`)
- **E2E / Manual Tests:**
  - Not automated; no Playwright/Cypress setup.
  - Manual verification required on both physical Ubuntu servers: deploy, crash (confirm no auto-restart + single email), unplug network (confirm offline badge + R14 alert + no recovery email), Admin shutdown, and manual power-on auto-resume.

## Common Patterns

**Async Testing:**
- Not yet present in `tests/Server.Tests/`. When writing async xUnit tests, return `Task` and avoid `async void` or `.Result`/`.Wait()`:

```csharp
[Fact]
public async Task Action_whenAgentDisconnected_returnsConflict()
{
    await Task.CompletedTask;
}
```

**Error Testing:**
- Not yet present in `tests/Server.Tests/`. Prefer `Assert.Throws<T>` / `Assert.ThrowsAsync<T>` for expected exceptions and explicit HTTP status assertions (`403`, `409`) for API tests.

## Identified Testing & Verification Gaps

- **No real test assertions yet:** `tests/Server.Tests/UnitTest1.cs` only asserts `true`.
- **Missing integration dependencies:** `Testcontainers.PostgreSql` and ASP.NET Core `Microsoft.AspNetCore.Mvc.Testing` are not yet referenced in `tests/Server.Tests/Server.Tests.csproj`.
- **No `Agent` test reference:** `tests/Server.Tests/Server.Tests.csproj` does not reference `src/Agent/Agent.csproj`, so Agent-side reconciliation/command logic will not be directly unit-testable until referenced or shared via `src/Contracts`.
- **Frontend lint not in CI:** `npm run lint` (`oxlint`) exists in `src/web/package.json` but is omitted from `.github/workflows/ci.yml`.
- **No frontend tests:** No Vitest/React Testing Library setup in `src/web/`.
- **No format check in CI:** `.editorconfig` rules are not verified in `.github/workflows/ci.yml` (`dotnet format --verify-no-changes` is absent).

---

*Testing analysis: 2026-12-22*
