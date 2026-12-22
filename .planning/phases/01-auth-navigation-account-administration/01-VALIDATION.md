---
phase: "1"
slug: "auth-navigation-account-administration"
status: ready
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-22"
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | xUnit 2.9.3 / Vite build / TypeScript compiler / Oxlint |
| **Config file** | `tests/Server.Tests/Server.Tests.csproj`, `src/web/package.json`, `src/web/tsconfig.app.json` |
| **Quick run command** | `dotnet test tests/Server.Tests/Server.Tests.csproj --no-restore && npm --prefix src/web run build && npx --prefix src/web tsc -p tsconfig.app.json --noEmit` |
| **Full suite command** | `dotnet test ServerWatch.slnx && npm --prefix src/web run build && npm --prefix src/web run lint` |
| **Estimated runtime** | ~120 seconds |

## Sampling Rate

- **After every task commit:** Run the quick command
- **After every plan wave:** Run the full suite command
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 120 seconds

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 01-01-01 | 01 | 1 | R1 | T-1-SC | PasswordHasher verification and generic 401/429 response | integration | `dotnet test tests/Server.Tests/Server.Tests.csproj --no-restore --filter FullyQualifiedName~AuthLoginFlowTests` | ✅ W0 planned | ⬜ pending |
| 01-01-02 | 01 | 1 | R1 | T-1-SC | Test fixture and Data Protection keys persist in Postgres | integration | `dotnet test tests/Server.Tests/Server.Tests.csproj --no-restore --filter FullyQualifiedName~ServerWebApplicationFactory` | ✅ W0 planned | ⬜ pending |
| 01-02-02 | 02 | 2 | R1-R2 | — | Login, Settings, and navigation UI behavior are observable | frontend test/build | `npm --prefix src/web test -- --run && npm --prefix src/web run build && npm --prefix src/web run lint` | ✅ W0 planned | ⬜ pending |
| 01-02-01 | 02 | 2 | R2 | T-1-06 | Settings email persistence and session navigation | integration/frontend | `dotnet test ... --filter FullyQualifiedName~SettingsTests && npm --prefix src/web test -- --run` | ✅ W0 planned | ⬜ pending |
| 01-03-01 | 03 | 3 | R3 | T-1-09 | Admin account/cap mutations and authorization | integration | `dotnet test tests/Server.Tests/Server.Tests.csproj --no-restore --filter FullyQualifiedName~User` | ✅ W0 planned | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

## Wave 0 Requirements

- [x] Plan 01 adds EF Core/Npgsql/PostgreSQL integration test dependencies and Testcontainers PostgreSQL
- [x] Plan 01 replaces `tests/Server.Tests/UnitTest1.cs` placeholder with a reusable `ServerWebApplicationFactory`, database fixture, and test data factory
- [x] Plan 02 adds Vitest/React Testing Library infrastructure and behavior tests for login, navigation, and Settings UI states
- [x] Plan 03 consumes the frontend test infrastructure for Admin account UI states
- [x] Plans 01-03 add application seams through `UserStore.cs` and endpoint/testable HTTP handlers

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Azure Container Apps single replica deployment and runtime secrets | R1-R3 | Requires configured Azure environment | Build image, configure secrets, deploy with `min=max=1`, verify startup Admin seeding and cookie auth on HTTPS |

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or explicit preconditions
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all test-infrastructure references in plans 01-03
- [x] No watch-mode flags
- [x] Feedback latency < 120s
- [x] `nyquist_compliant: true` set because Plan 01 creates the fixture and frontend test infrastructure and subsequent plans consume it

**Approval:** pending
