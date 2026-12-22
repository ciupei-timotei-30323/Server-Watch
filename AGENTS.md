# Project constraints

Use `docs/PRD.md` as the source of truth; `docs/ARCHITECTURE.md` is not finalized. Track each Must requirement explicitly: R1 authentication and Admin seeding; R2 settings and navigation; R3 Admin account management; R4 server monitoring; R5 shutdown/recovery; R6 user isolation; R7 constrained public-image deployment; R8 deterministic placement; R9 lifecycle without crash auto-restart; R10 safe logs; R11 quota display; R12 cap enforcement; R13 cap-reduction emails; R14 outage emails without recovery emails; R15 crash emails without auto-restart; R16 offline continuity without action queues; R17 UI-based workflows. Keep R18 (Cloudflare Tunnel / `morannon.systems`) deferred until requested.

Never enable Docker privileged mode, host networking, or volumes. Never auto-restart crashed containers (R15), emit environment-variable values in logs or plaintext UI (R7, R10), add Wake-on-LAN or remote power-on (R5), queue actions while offline (R16), or send recovery emails on reconnect (R14). Reserve `0.5 vCPU` and `1024 MB` RAM per Ubuntu host (R4, R8).

Host the backend on Azure Container Apps with `minReplicas: 1`, `maxReplicas: 1`, and **Single active revision mode**.
