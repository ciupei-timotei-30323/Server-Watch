# Project constraints

`docs/PRD.md` is the source of truth. `docs/ARCHITECTURE.md` is not finalized; do not preempt the separate architecture decision.

Track and satisfy each Must requirement explicitly: R1 authentication and secure initial Admin seeding; R2 settings, account navigation, and logout; R3 Admin account and compute-cap management; R4 Admin server and resource monitoring; R5 Admin-initiated shutdown and eligible recovery; R6 strict user resource isolation; R7 public-image deployment with hard limits and masked environment values; R8 deterministic placement using allocatable capacity; R9 container lifecycle management without crash auto-restart; R10 buffered/live logs without environment values; R11 user container usage and quota display; R12 hard compute-cap enforcement; R13 cap-reduction warning and stop-report emails; R14 one unexpected server-outage notification with no recovery email; R15 one crash notification and no auto-restart; R16 offline continuity without queued actions; R17 workflows, states, and errors handled in the UI without CLI steps. Keep R18 (Cloudflare Tunnel / `morannon.systems`) deferred until requested.

Never enable Docker privileged mode, host networking, or volumes. Never auto-restart crashed containers (R15). Never emit environment-variable values in logs or plaintext UI (R7, R10). Do not add Wake-on-LAN or remote power-on (R5), offline action queues (R16), or recovery emails on reconnect (R14). Reserve `0.5 vCPU` and `1024 MB` RAM for the OS on each Ubuntu host (R4, R8).

Backend hosting must use Azure Container Apps with `minReplicas: 1`, `maxReplicas: 1`, and **Single active revision mode**.
