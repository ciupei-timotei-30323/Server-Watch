# Decisions (ADR & Resolved Ingest Decisions)

No ADR-classified source documents (`type: ADR`) were present in `.planning/intel/classifications/` (`0` ADR files). The two locked entries below record explicit user resolutions applied during synthesis over the classified `PRD` and `SPEC` sources.

## DEC-manifest-precedence: PRD authoritative over SPEC via ingest manifest
- source: .planning/ingest-manifest.yaml (also docs/PRD.md, docs/ARCHITECTURE.md)
- status: locked
- decision: `docs/PRD.md` (manifest precedence `0`) is the authoritative source of truth over `docs/ARCHITECTURE.md` (manifest precedence `1`). Where `PRD` and `SPEC` contradict, `PRD` wins and `SPEC` details are either dropped or subordinated as non-contradicting implementation notes. This resolves the prior warning regarding `docs/PRD.md` header `Status: Draft (Decisions Locked)` versus classification JSON `locked: false`.
- scope: document precedence, conflict resolution, synthesis rules

## DEC-r18-cloudflare-api: R18 deferred and managed exclusively via Cloudflare API
- source: user resolution of prior .planning/INGEST-CONFLICTS.md warning (superseding docs/ARCHITECTURE.md §7 `ApplyTunnel` entry)
- status: locked
- decision: R18 (`cloudflared` / `morannon.systems`) is deferred until R1–R17 are complete and requested, and will be managed exclusively via the Cloudflare API (backend rebuilds tunnel ingress list and manages proxied CNAMEs directly). Do NOT include `ApplyTunnel` as a backend-to-agent SignalR command on `/hubs/agent`.
- scope: R18 Cloudflare Tunnel management, SignalR agent protocol, roadmap scoping
