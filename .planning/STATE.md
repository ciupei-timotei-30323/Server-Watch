---
gsd_state_version: "1.0"
milestone: v1.0
current_phase: 1
current_phase_name: Auth, Navigation & Account Administration
status: executing
stopped_at: Phase 1 plans created and verified
last_updated: "2026-12-22T21:33:12.997Z"
last_activity: 2026-12-22
last_activity_desc: Project initialized from ingested docs (`docs/PRD.md` > `docs/ARCHITECTURE.md`) and codebase map
state_head: 909d03b51e4836ceb5f07b8ec3bb9ad82e06ac1d
progress:
  total_phases: 5
  completed_phases: 0
  total_plans: 4
  completed_plans: 0
---

# Project State

## Project Reference

See: `.planning/PROJECT.md` (updated 2026-12-22)

**Core value:** Trusted users can deploy and manage strictly constrained, isolated containers across two home Ubuntu servers from a single web dashboard—with deterministic auto-placement, hard compute caps, reliable failure alerts, and zero manual CLI work.
**Current focus:** Phase 1 — Auth, Navigation & Account Administration

## Current Position

Phase: 1 (Auth, Navigation & Account Administration) — READY TO EXECUTE
Plan: 0 of TBD in current phase
Status: Ready to execute
Last activity: 2026-12-22 — Project initialized from ingested docs (`docs/PRD.md` > `docs/ARCHITECTURE.md`) and codebase map

Progress: [░░░░░░░░░░] 0%

## Performance Metrics

**Velocity:**
- Total plans completed: 0
- Average duration: - min
- Total execution time: 0.0 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| - | - | - | - |

**Recent Trend:**
- Last 5 plans: -
- Trend: -

*Updated after each plan completion*

## Accumulated Context

### Decisions

Full locked decision log lives in `.planning/PROJECT.md` (`<decisions>`). Key highlights:
- `DEC-manifest-precedence`: `docs/PRD.md` (precedence `0`) overrides `docs/ARCHITECTURE.md` (precedence `1`).
- `DEC-r18-cloudflare-api`: R18 (`cloudflared` / `morannon.systems`) deferred until R1–R17 complete & requested; Cloudflare API only (no `ApplyTunnel` SignalR command).
- Single root solution (`ServerWatch.slnx`: `Server`, `Agent`, `Contracts`, `Server.Tests`) + `src/web` (emits to `src/Server/wwwroot/`) + `deploy`; Azure Container Apps `min = max = 1`, Single active revision mode.
- Hard constraints: no privileged/host-net/volumes, no auto-restart on crash (R15), no crash cooldown/dedup, no env var logging/display (R7/R10), no Wake-on-LAN (R5), no offline queue/HTTP `409` (R16), no recovery emails (R14), `0.5 vCPU` (`500m`) + `1024 MB` OS reserve (R4/R8).

### Pending Todos

None yet.

### Blockers/Concerns

- Target/defense date: **2027-01-05** (budget ceiling `$100`); non-software deliverables (rubric items 18–21) tracked separately outside the software repo.
- Locked runtime NuGet packages (EF Core/Npgsql, Data Protection EF Core keys, `Docker.DotNet`, SignalR server/client, Testcontainers PostgreSQL) are not yet installed in the skeleton repo.

## Deferred Items

| Category | Item | Status | Deferred At | Milestone |
|----------|------|--------|-------------|-----------|
| Feature | R18 (`cloudflared` / `morannon.systems`, Cloudflare API only) | Deferred until R1–R17 complete & requested | 2026-12-22 | v1.0 |

## Session Continuity

Last session: 2026-12-22T21:33:06.908Z
Stopped at: Phase 1 plans created and verified
Resume file: /home/timo/Documents/Server-Watch/.planning/phases/01-auth-navigation-account-administration/01-01-PLAN.md
