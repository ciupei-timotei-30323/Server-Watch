# Project constraints

Treat `docs/PRD.md` as the source of truth and follow the locked stack: ASP.NET Core .NET 10 server; React/Vite/TypeScript with shadcn/ui static files; PostgreSQL on Neon with EF Core/Npgsql; .NET Worker Service with Docker.DotNet under systemd; outbound SignalR WebSockets; cookie sessions with ASP.NET PasswordHasher; and Brevo transactional HTTP email. These are reference choices only; implement features only when requested.

Keep one root solution with Server, Agent, Contracts, and Server.Tests, plus `src/web` and `deploy`; do not add unrequested projects or layers.

Track R1 authentication and Admin seeding; R2 settings/navigation/logout; R3 account and cap management; R4 server monitoring; R5 shutdown/recovery; R6 user isolation; R7 constrained image deployment; R8 deterministic placement; R9 container lifecycle; R10 safe logs; R11 quota display; R12 cap enforcement; R13 cap-reduction emails; R14 outage emails; R15 crash emails; R16 offline continuity; and R17 UI-based workflows. Keep R18 (`cloudflared` / `morannon.systems`) deferred until R1–R17 are complete and requested.

Never enable Docker privileged mode, host networking, or volumes. Never auto-restart crashed containers (R15), log or display environment-variable values (R7, R10), add Wake-on-LAN or remote power-on (R5), queue offline actions (R16), or send recovery emails (R14). Reserve `0.5 vCPU` and `1024 MB` RAM per Ubuntu host (R4, R8).

When Azure is added, use Azure Container Apps with one replica (`min` = `max` = `1`), Single active revision mode, and runtime secrets stored on the app.
