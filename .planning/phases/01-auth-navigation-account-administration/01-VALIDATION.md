---
phase: "1"
slug: "auth-navigation-account-administration"
status: ready
nyquist_compliant: false
wave_0_complete: false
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
| 01-01-01 | 01 | 1 | R1 | T-01-01, T-01-04, T-01-SC | PostgreSQL-backed login, Admin seed, migration, and durable Data Protection | integration + build | `set -e; dotnet test tests/Server.Tests/Server.Tests.csproj --filter FullyQualifiedName~AuthLoginFlowTests; npm --prefix src/web run build` | No — created by task | UNVALIDATABLE: target suite and fixture absent at HEAD |
| 01-01-02 | 01 | 1 | R1 | T-01-02, T-01-03 | Generic credential/rate-limit response, session revocation, and antiforgery | integration + build/lint | `set -e; dotnet test tests/Server.Tests/Server.Tests.csproj --filter FullyQualifiedName~AuthSecurityTests; npm --prefix src/web run build; npm --prefix src/web run lint` | No — created by task | UNVALIDATABLE: target test class absent at HEAD |
| 01-02-01 | 02 | 2 | R1, R2 | T-01-05, T-01-06, T-01-08 | Settings identity/email persistence, antiforgery, and approved browser behavior | integration + frontend test/build | `set -e; dotnet test tests/Server.Tests/Server.Tests.csproj --filter FullyQualifiedName~SettingsTests; npm --prefix src/web test -- --run; npm --prefix src/web run build` | No — created by task | UNVALIDATABLE: test suite/config/script absent at HEAD |
| 01-02-02 | 02 | 2 | R2 | T-01-07 | Logout invalidates session; responsive navigation returns to Login | integration + build/lint | `set -e; dotnet test tests/Server.Tests/Server.Tests.csproj --filter FullyQualifiedName~AuthNavigationTests; npm --prefix src/web run build; npm --prefix src/web run lint` | No — created by task | UNVALIDATABLE: target test suite absent at HEAD |
| 01-03-01 | 03 | 3 | R2, R3 | T-01-09, T-01-10 | Admin-only exact cap persistence, validation, and Standard User denial | integration + build | `set -e; dotnet test tests/Server.Tests/Server.Tests.csproj --filter FullyQualifiedName~UserCapTests; npm --prefix src/web run build` | No — created by task | UNVALIDATABLE: target suite/UserStore absent at HEAD |
| 01-03-02 | 03 | 3 | R3 | T-01-09, T-01-11, T-01-12 | Standard User creation, disable/delete protections, and safe UI states | integration + build/lint | `set -e; dotnet test tests/Server.Tests/Server.Tests.csproj --filter FullyQualifiedName~UserAdministrationTests; npm --prefix src/web run build; npm --prefix src/web run lint` | No — created by task | UNVALIDATABLE: target test suite absent at HEAD |
| 01-04-01 | 04 | 4 | R1 | T-01-13, T-01-SC | Secret-safe ACA provisioning with fixed single-replica configuration | local syntax/build + deployment | `set -e; bash -n deploy/azure/deploy.sh; set -o pipefail; az bicep build --file deploy/azure/main.bicep --stdout \| python3 -c 'import json,sys; json.load(sys.stdin)'; docker build -f deploy/Dockerfile .; deploy/azure/deploy.sh` | No — created by task | UNVALIDATABLE: deployment sources and declared external setup absent at HEAD |
| 01-04-02 | 04 | 4 | R1 | T-01-14, T-01-15 | Deployed replica/revision/HTTPS properties and live SPA response | live deployment check | `set -e; bash -n deploy/azure/verify.sh; deploy/azure/verify.sh` | No — created by task | UNVALIDATABLE: verify script and deployed app absent at HEAD |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

## Wave 0 Requirements

- [ ] Plan 01 adds EF Core/Npgsql/PostgreSQL integration test dependencies and Testcontainers PostgreSQL
- [ ] Plan 01 adds a reusable `ServerWebApplicationFactory` with PostgreSQL-backed fixture setup
- [ ] Plan 02 adds Vitest/React Testing Library infrastructure and behavior tests for login, navigation, and Settings UI states
- [ ] Plan 03 consumes the frontend test infrastructure for Admin account UI states
- [ ] Plans 01-03 add application seams through `UserStore.cs` and endpoint/testable HTTP handlers

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Azure Container Apps single replica deployment and runtime secrets | R1-R3 | Requires configured Azure environment | Build image, configure secrets, deploy with `min=max=1`, verify startup Admin seeding and cookie auth on HTTPS |

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or explicit preconditions
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] No watch-mode flags
- [x] Validation records expose current-HEAD limitations rather than claiming unrun coverage
- [ ] Wave 0 is complete only after planned test fixtures and frontend test infrastructure exist and their checks run
- [ ] Set `nyquist_compliant: true` only after executable per-task coverage is confirmed

**Approval:** pending

The eight task commands are specified and rooted against the repository's existing project directories, but target suites, Vitest scripts, and deployment assets are not present at the current planning HEAD. Therefore the validation map records them as unvalidatable at this time; Nyquist and Wave 0 remain false until their implementation tasks create and execute that coverage.
