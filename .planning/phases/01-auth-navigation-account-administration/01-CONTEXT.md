# Phase 1: Auth, Navigation & Account Administration - Context

**Gathered:** 2026-12-22
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 1 delivers the authenticated login experience, role-scoped navigation, account Settings, and Admin account/cap administration for R1, R2, and R3. It establishes the durable Postgres-backed auth and account foundation used by later phases.

</domain>

<decisions>
## Implementation Decisions

### Login Screen and Error Handling
- **D-01:** Use a full-width minimal login form rather than a centered card or split-screen layout.
- **D-02:** Display invalid-credential errors below the password field.
- **D-03:** During login submission, disable the form fields and show a spinner.
- **D-04:** Use the standard generic login error for invalid credentials and rate-limited attempts; do not disclose whether the username or password is wrong and do not expose a separate retry-later message.

### the agent's Discretion
- Server-side login implementation, session lifetime, password validation details, exact error copy within the generic-error constraint, and account/navigation implementation details not changed by the captured login decisions.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Source of truth
- `docs/PRD.md` - Authoritative product requirements R1-R3 and all Phase 1 constraints.
- `docs/ARCHITECTURE.md` - Target ASP.NET Core, React, Postgres, authentication, and deployment architecture.

### Roadmap and requirements
- `.planning/ROADMAP.md` - Phase 1 boundary, goal, and success criteria.
- `.planning/REQUIREMENTS.md` - Locked R1, R2, and R3 requirements.
- `.planning/PROJECT.md` - Project-level locked decisions and constraints.
- `AGENTS.md` - Repository and security constraints.

### Existing code context
- `.planning/codebase/STRUCTURE.md` - Existing feature folders and frontend/backend locations.
- `.planning/codebase/ARCHITECTURE.md` - Target architecture and integration patterns.
- `.planning/codebase/STACK.md` - Locked framework and package stack.
- `.planning/codebase/CONVENTIONS.md` - Repository naming, formatting, and coding conventions.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/Server/Features/Auth/` - Reserved for login, logout, session, and startup Admin seeding.
- `src/Server/Features/Users/` - Reserved for Settings email editing and Admin account/cap management.
- `src/web/src/components/` and `src/web/src/components/ui/` - Home for shared React components and shadcn/ui primitives.
- `src/web/src/lib/utils.ts` - Re-exports `cn` for conditional Tailwind classes.

### Established Patterns
- ASP.NET Core vertical feature slices under `src/Server/Features/<Feature>/`.
- React 19 + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui `base-nova`.
- C# PascalCase types and camelCase locals; React component files use PascalCase.
- Cookies use `HttpOnly`, `Secure`, `SameSite=Strict`; invalid credentials use a generic error.

### Integration Points
- `src/Server/Program.cs` will register auth, database, endpoints, and static SPA hosting.
- `src/web/src/App.tsx` and `src/web/src/main.tsx` are the current frontend entry points.
- Vite builds the SPA into `src/Server/wwwroot/`, where ASP.NET Core serves it from the same origin.
- PostgreSQL/EF Core persistence and `PasswordHasher` are planned under the locked stack and are not yet installed.

</code_context>

<specifics>
## Specific Ideas

- Login is a full-width minimal form.
- The password-field area is the inline location for the generic authentication error.
- The form becomes non-interactive with a spinner while submitting.
- Rate limiting remains security-safe and visually uses the same generic login error rather than a retry-later-specific message.

</specifics>

<deferred>
## Deferred Ideas

None - discussion stayed within the Phase 1 scope.

</deferred>

---

*Phase: 1-Auth, Navigation & Account Administration*
*Context gathered: 2026-12-22*
