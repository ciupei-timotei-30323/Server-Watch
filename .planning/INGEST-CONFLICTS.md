## Conflict Detection Report

### BLOCKERS (0)

None. No LOCKED-vs-LOCKED ADR contradictions (0 ADRs in ingest set), no merge-mode existing locked context conflicts (MODE: new), no UNKNOWN or low-confidence classifications, and no cross-reference cycles (`docs/ARCHITECTURE.md -> docs/PRD.md`, DAG depth 1, cap 50).

### WARNINGS (0)

None. Both prior warnings were explicitly resolved by user decisions and recorded below under INFO.

### INFO (9)

[INFO] Manifest precedence confirmed: PRD (0) > SPEC (1)
  Found: Prior warning flagged `docs/PRD.md` header `Status: Draft (Decisions Locked)` versus `locked: false` in `.planning/intel/classifications/PRD-92db2bf0.json` and `ARCHITECTURE-55dd461d.json`.
  Note: Resolved via `.planning/ingest-manifest.yaml` explicit precedence (`PRD=0` overrides `SPEC=1`). `docs/PRD.md` is the authoritative source of truth; `docs/ARCHITECTURE.md` details are retained only where compatible and subordinated on contradiction.

[INFO] R18 tunnel management path resolved: Cloudflare API only (deferred)
  Found: Prior warning flagged `docs/ARCHITECTURE.md` §7 listing `ApplyTunnel` as a backend-to-agent SignalR command while §1 and §8 describe backend-managed Cloudflare API ingress.
  Note: Resolved by user decision: R18 (`cloudflared` / `morannon.systems`) is deferred until R1–R17 are complete and requested, and will be managed exclusively via the Cloudflare API. `ApplyTunnel` is excluded from `/hubs/agent` SignalR commands.

[INFO] Auto-resolved: PRD > SPEC on Pending vs running containers in admission math
  Found: `docs/PRD.md` R8, R11, and R12 define scheduling, quota display, and cap math using running containers only, whereas `docs/ARCHITECTURE.md` §6 included `Pending` containers in `reserved` alongside `pg_advisory_xact_lock`.
  Note: `PRD` wins (`0 < 1`). Synthesized intel defines admission/quota/scheduling math using running containers only; `Pending` is dropped from the canonical math rule. `pg_advisory_xact_lock` is retained strictly as a non-contradicting transaction concurrency mechanism to prevent parallel double-booking.

[INFO] Auto-resolved: PRD > SPEC on admission check scope
  Found: `docs/PRD.md` R12 explicitly names deploy and start as cap-blocked actions, whereas `docs/ARCHITECTURE.md` §6 applies `AdmissionService` to deploy, start, restart, redeploy, and auto-resume (excluding the container being changed).
  Note: `PRD` wins (`0 < 1`). Canonical R12 wording keeps deploy and start primary (and R5 already skips auto-restart that would exceed cap). SPEC's unified `AdmissionService` coverage for restart, redeploy, and auto-resume is noted as subordinated compatible implementation detail.

[INFO] Auto-resolved: PRD > SPEC on first-deploy failure record lifecycle
  Found: `docs/PRD.md` R7 requires invalid/private images to return an error without creating a container record, whereas `docs/ARCHITECTURE.md` §5 and §8 insert a `Pending` record prior to pull/start and delete it on failure.
  Note: `PRD` wins (`0 < 1`). Canonical contract requires no container record left persisted on first-deploy error; any transitory internal state must not remain after pull or start failure.

[INFO] Auto-resolved: PRD > SPEC on R15 crash alert (no cooldown/deduplication)
  Found: `docs/PRD.md` R15 and §7 Non-Goals require an unexpected non-user-initiated exit while the host server remains online to leave the container stopped (no auto-restart) and send one email without cooldown/deduplication logic, whereas `docs/ARCHITECTURE.md` §7 describes `boot_id` reconciliation and transition-into-`Crashed` emission.
  Note: `PRD` wins (`0 < 1`). Canonical R15 forbids cooldown/deduplication logic and auto-restart. SPEC's `boot_id` reboot-vs-crash distinction and transition-into-`Crashed` replay guard are subordinated solely as non-cooldown protocol implementation notes.

[INFO] Auto-resolved: PRD > SPEC on offline server handling for Delete, Disable, and R13
  Found: `docs/PRD.md` R3 requires Delete to remove all user containers (and any R18 routes) before deleting the account and R16 forbids queuing offline actions, whereas `docs/ARCHITECTURE.md` §8 refuses user Delete when a container is on an offline server and stops a disabled user's or R13-targeted containers on reconnect.
  Note: `PRD` wins (`0 < 1`). Canonical intel enforces no offline action queueing (HTTP `409` for disconnected commands) and preserves R3's requirement that Delete removes all containers before deleting the account. Stopping disabled/R13 containers on reconnect is subordinated as desired-state reconciliation rather than queued user actions.

[INFO] Auto-resolved: PRD > SPEC on state persistence across replica restarts
  Found: `docs/PRD.md` §5 specifies that state persists in Postgres and the single replica reconnects to 15-second heartbeats inside the 2-minute R14 timeout, whereas `docs/ARCHITECTURE.md` §8 and §11 keep heartbeats, live stats, and timers in memory (persisting `last_seen_at` only on connect/disconnect) with a 2-minute restart grace window to stay within Neon's 100 compute-hour free tier.
  Note: `PRD` wins (`0 < 1`). Durable state must persist in Postgres across replica restarts. Neon free-tier guidance (avoiding unnecessary DB writes for every 15-second telemetry tick) is retained only as compatible optimization guidance that does not contradict durable persistence or R14 behavior.

[INFO] Auto-resolved: Compatible SPEC refinements retained (naming, HTTP 403, PUT update route)
  Found: `docs/ARCHITECTURE.md` §5 stores DB enum `CapExceeded` (vs `docs/PRD.md` R17 UI text `Cap Exceeded`), §10 specifies HTTP `403` for PRD R6 authorization errors, and §9 maps updates/redeploy to `PUT /api/containers/{id}` with no separate `/redeploy` route.
  Note: These `SPEC` details do not contradict `PRD` and are retained as compatible refinements in synthesized intel.
