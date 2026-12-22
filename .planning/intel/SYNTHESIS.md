# Synthesis Summary

Entry point for downstream `gsd-roadmapper`. Synthesized in `new` mode using explicit per-doc manifest precedence from `.planning/ingest-manifest.yaml`: `docs/PRD.md` (`precedence: 0`) overrides `docs/ARCHITECTURE.md` (`precedence: 1`). All prior conflict warnings have been resolved by user decisions.

## Document Counts
- Total classified documents: 2
- `PRD`: 1 (`docs/PRD.md`, confidence: `high`, precedence: `0`)
- `SPEC`: 1 (`docs/ARCHITECTURE.md`, confidence: `medium`, precedence: `1`)
- `ADR`: 0
- `DOC`: 0
- `UNKNOWN`: 0
- Cross-reference cycles: 0 (`docs/ARCHITECTURE.md -> docs/PRD.md`, DAG depth 1 / cap 50)

## Decisions Locked
- Locked ADRs (from `type: ADR` docs): 0
- Locked resolved ingest decisions in `.planning/intel/decisions.md`: 2 (`DEC-manifest-precedence` from `.planning/ingest-manifest.yaml`; `DEC-r18-cloudflare-api` from user R18 resolution — deferred, Cloudflare API only, no `ApplyTunnel` SignalR command)

## Requirements Extracted
- Count: 18 (17 `[Must]`, 1 `[Could — build last; cut if behind]`, deferred)
- Source: `docs/PRD.md` (with compatible non-contradicting `SPEC` refinements explicitly noted)
- IDs: `REQ-R1-auth-admin-seeding`, `REQ-R2-settings-navigation-logout`, `REQ-R3-account-and-cap-management`, `REQ-R4-server-monitoring`, `REQ-R5-shutdown-and-recovery`, `REQ-R6-user-isolation`, `REQ-R7-constrained-image-deployment`, `REQ-R8-deterministic-placement`, `REQ-R9-container-lifecycle`, `REQ-R10-safe-logs`, `REQ-R11-quota-display`, `REQ-R12-cap-enforcement`, `REQ-R13-cap-reduction-emails`, `REQ-R14-outage-emails`, `REQ-R15-crash-emails`, `REQ-R16-offline-continuity`, `REQ-R17-ui-based-workflows`, `REQ-R18-cloudflare-tunnel-exposure`

## Constraints Extracted
- Count: 13
- Breakdown by type: `schema`: 2, `protocol`: 2, `api-contract`: 1, `nfr`: 8
- Sources: `docs/PRD.md` (precedence `0`), `docs/ARCHITECTURE.md` (precedence `1`), user R18 resolution

## Context Topics
- Count: 11
- Topics: Problem/Course Context/Rubric Scope, Target Users & Anti-Personas, Core MVP Workflow (Happy Path), System Overview & Topology, Edge Cases & Failure Modes, Non-Goals (Out of Scope for v1), Success Signals, Assumptions & Open Questions, Glossary, Reference Build Order (14-Day Schedule), Resolved Ingest Decisions (R18 & Precedence)

## Conflicts Summary
- Blockers: 0
- Warnings (competing variants / unresolved ambiguities): 0
- Info (resolved / auto-resolved): 9 (2 resolved prior warnings + 7 `PRD > SPEC` resolutions/compatible refinements)

## Output Files
- `.planning/intel/decisions.md`
- `.planning/intel/requirements.md`
- `.planning/intel/constraints.md`
- `.planning/intel/context.md`
- `.planning/intel/SYNTHESIS.md`
- `.planning/INGEST-CONFLICTS.md`

STATUS: READY — safe to route
