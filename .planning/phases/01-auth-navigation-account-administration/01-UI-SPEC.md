---
phase: "1"
slug: "auth-navigation-account-administration"
status: approved
shadcn_initialized: true
preset: "base-nova / neutral / Geist / Lucide (preset b2fA)"
created: "2026-12-22"
---

# Phase 1 — UI Design Contract

> Visual and interaction contract for authentication, navigation, Settings, and Admin account/cap administration.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | shadcn/ui |
| Preset | base-nova, neutral base color, preset `b2fA`; source: `src/web/components.json` and `npm exec -- shadcn info` from `src/web` |
| Component library | Base UI (`@base-ui/react`) |
| Icon library | Lucide (`lucide-react`) |
| Font | Geist Variable (`@fontsource-variable/geist`); existing `--font-sans` token |
| Styling | Tailwind CSS v4 and CSS variables in `src/web/src/index.css` |
| Theme | Existing light neutral tokens; do not add a theme toggle in this phase |
| Radius | Existing `--radius: 0.625rem` (10px) |

The current `App.tsx` is Vite starter content, not a reusable application UI. The current `App.css` is starter styling. Replace those presentation patterns for this phase; preserve the existing global Geist, neutral shadcn tokens, and same-origin SPA approach. There are no local `components/ui` primitives yet.

---

## Component Inventory

Enumerated by `cd src/web && npm exec -- shadcn info` — 0 components — shadcn@4.24.1 — 2026-12-22.
Filesystem cross-check: `find src/web/src/components/ui -maxdepth 1 -type f -name '*.tsx' | wc -l` — 0 files (matches CLI).

This inventory is non-exhaustive and is not a closed allowlist. No generated UI components are installed; use shadcn's official Base UI primitives where needed, and check for an appropriate primitive before hand-rolling one.

| Component | Import path | Notes |
|-----------|-------------|-------|
| None installed | — | Generate needed primitives from the official shadcn registry; confirm the generated implementation and API in the project before use. |

---

## Spacing Scale

Declared values (multiples of 4):

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Icon-to-label gaps, tight inline spacing |
| sm | 8px | Label/control gaps, compact navigation spacing |
| md | 16px | Form row gaps, standard content spacing |
| lg | 24px | Page section padding |
| xl | 32px | Main content groups and desktop page gutters |
| 2xl | 48px | Separation between major page regions |
| 3xl | 64px | Login page outer breathing room on wide viewports |

Exceptions: none.

---

## Typography

Use the existing Geist Variable sans-serif. Exactly two weights are permitted: regular (400) and semibold (600).

| Role | Size | Weight | Line Height |
|------|------|--------|-------------|
| Label / compact navigation | 14px | 600 | 1.4 |
| Body / form values | 16px | 400 | 1.5 |
| Section heading | 20px | 600 | 1.2 |
| Page title | 28px | 600 | 1.2 |

---

## Color

Use the existing CSS variables; do not add a new brand hue for Phase 1. The percentages describe the intended visual balance of the page, not a requirement to measure pixels.

| Role | Value | Usage |
|------|-------|-------|
| Dominant (60%) | `--background: oklch(1 0 0)` | Main page canvas and form/page backgrounds |
| Secondary (30%) | `--sidebar: oklch(0.985 0 0)` and `--card: oklch(1 0 0)` with `--border: oklch(0.922 0 0)` | Navigation surface, grouped account content, input boundaries |
| Accent (10%) | `--primary: oklch(0.205 0 0)` with `--primary-foreground: oklch(0.985 0 0)` | Reserved for primary form actions and the active navigation marker only |
| Destructive | `--destructive: oklch(0.577 0.245 27.325)` | Disable/delete confirmation actions and destructive feedback only |

Accent reserved for: Sign in, Create user, Save email, Save caps, and a restrained active-navigation indicator. Do not apply the accent to every interactive element; use neutral surfaces and the existing `--ring` token for keyboard focus.

---

## Copywriting Contract

| Element | Copy |
|---------|------|
| Primary CTA | Login: **Sign in**. Admin account workflow: **Create user**. Use **Save email** and **Save caps** for their respective edits. |
| Empty state heading | **No Standard Users yet.** |
| Empty state body | **Create a Standard User account to grant dashboard access.** |
| Login error state | **Invalid username or password.** Render inline directly below the password field for invalid credentials and rate-limited attempts; use identical text and presentation for both. Do not show a retry-later message or disclose which credential was incorrect. |
| Account-load error | **Couldn’t load accounts. Check your connection and try again.** Provide a **Try again** action. |
| Save error | **Couldn’t save changes. Try again.** Keep entered non-password values so the user can correct/retry. |
| Email validation | **Enter a valid email address.** For an empty required email, use **Email is required.** |
| Cap validation | **Enter a positive CPU and memory cap.** Field-level messages identify which value needs correction. |
| Duplicate username | **That username is already in use.** |
| Disable confirmation | **Disable {username}? They will be signed out and blocked from logging in.** Actions: **Keep user** and **Disable user**. |
| Delete confirmation | **Delete {username}? This permanently removes the account and cannot be undone.** Actions: **Keep account** and **Delete user**. |

---

## Screen & Interaction Contracts

### Primary Visual Anchors

- **Login:** The primary visual anchor is the full-width **Sign in** action beneath the password field and its inline validation area. The form is intentionally unadorned; do not introduce a centered card, brand panel, illustration, or competing headline.
- **Settings:** The primary visual anchor is the page title and the account summary/identity block, followed by the editable email field and its **Save email** action. Read-only account details establish context before the single edit affordance.
- **Account Administration:** The primary visual anchors are the page title, the account collection/table, and the **Create user** action. The table identity/status/cap columns and row actions remain the dominant data surface; do not introduce monitoring or container controls.

### Login

- Render an uncluttered, full-width minimal form on the page canvas: username first, password second, then the full-width **Sign in** action. Do not use a centered card, split-screen hero, or decorative marketing panel. Inputs and action span the available form width.
- Label both fields visibly; use password input masking and associate validation/error text with the password control. Do not add password-change or password-recovery UI in this phase.
- During submit, disable the username and password fields and the submit control. Show an in-button spinner with an accessible “Signing in” busy status. Prevent duplicate submits.
- On invalid credentials or rate limiting, show only the exact generic error from the Copywriting Contract immediately below the password field. Do not distinguish 401/429 visually or with different copy. Re-enable fields after the response.
- On successful login, continue to the requested authenticated view or the app’s default authenticated page. Unauthenticated navigation to protected routes resolves to the login view; API authorization errors do not render raw server responses.

### Authenticated navigation shell

- Every authenticated view has a persistent navigation menu with **Settings** and **Log Off** for all roles. Show **Account Administration** only for Admin. Keep role checks authoritative on the server; hiding a link is not authorization.
- Use a quiet neutral navigation surface and a clearly identifiable active page. Log Off is an explicit action, not a navigation to a public URL; successful logout ends the session and returns to Login.
- On wide screens, use a simple navigation rail beside the content. At narrow widths, reflow it into a compact, visible navigation region above the page content; labels and Log Off remain reachable without clipping or horizontal page overflow.
- Do not add container deployment, server monitoring, or other later-phase navigation entries.

### Settings

- Show account details as read-only values: username and role for all users; CPU and RAM compute caps for Standard Users only. Do not present Admin as able to deploy containers.
- Provide one editable email field and a **Save email** action. No other account attribute is editable here; specifically, do not add a password-change control.
- Reject empty or malformed email addresses with an adjacent field-level message. On success, retain the page and show a restrained saved confirmation; on failure, preserve the typed email and provide the documented retry path.

### Admin — Account Administration

- Restrict the page and its data/actions to Admin. The page manages Standard User accounts only; do not expose Admin as a manageable/deployable user and do not add container controls.
- Show a responsive account list with username, email, enabled/disabled status, CPU cap (vCPU), RAM cap (MB), and row actions. Display cap values in user-readable units (for example, `0.5 vCPU` and `512 MB`); preserve numeric precision and never silently round a cap to a different value.
- **Create user** reveals an inline form containing username, password, email, CPU cap (vCPU), and RAM cap (MB). Both caps are required positive numeric values. Keep validation adjacent to the relevant field; retain safe entered values on recoverable failure, but clear the password after submission.
- **Edit caps** opens editable CPU (vCPU) and RAM (MB) values for the selected Standard User with **Save caps** and **Discard cap changes**. Do not place cap edits in Settings.
- Disable and delete are distinct destructive row actions. Require an explicit confirmation naming the target username; the confirmation copy and buttons must match the Copywriting Contract. Disabling immediately ends active sessions and blocks future login. Deleting is irreversible. Never offer these actions for the Admin account.
- An empty account list uses the exact empty-state copy above. Do not show a separate empty-state panel when at least one Standard User exists.

---

## UI Considerations

Applicable state considerations resolved: 8 covered, 0 backstop, 0 unresolved.

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| empty | Admin Standard User collection | ✅ covered | At zero accounts show “No Standard Users yet.” and the documented next step; keep the Create user action visible. |
| loading | Login form, Settings data, Admin account list, mutations | ✅ covered | Login submit disables all fields/actions and shows its spinner; data surfaces show a compact neutral skeleton; save actions disable only while their request is in flight. |
| error | Login, Settings, Admin list and mutations | ✅ covered | Login uses the single generic credential/rate-limit error below password; data-load and save failures use their documented problem-plus-next-step copy and retry affordance. |
| populated | Admin account collection | ✅ covered | Render account rows with identity, status, both caps, and actions; Settings shows current read-only identity/cap values plus the email editor. |
| partial | Account summaries and Settings details | ✅ covered | Render only complete account records; if required account data is missing, show the page-level load error rather than silently omitting fields or rendering misleading cap values. |
| overflow | Admin account list, navigation | ✅ covered | At narrow widths keep the account table in a horizontally scrollable region with headers and row actions reachable; reflow navigation above content and prevent page-level horizontal overflow. |
| zero-one-many | Admin account collection | ✅ covered | Zero uses the documented empty state; one and many use the same table structure, with singular/plural count text (“1 account” / “N accounts”). |
| long-text | Username, email, account error copy, navigation labels | ✅ covered | Wrap long usernames/emails within cells and allow error copy to wrap; do not truncate identifiers or obscure destructive-action targets. |

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | None in this phase contract; no local components are installed | Not required — no registry blocks used (2026-12-22) |
| Third-party registries | None | Not applicable — none declared (2026-12-22) |

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS

**Approval:** approved - 2026-12-22

---

## Scope and Source Decisions

- Locked login decisions D-01–D-04 from `01-CONTEXT.md` are preserved: full-width minimal non-card form; generic error directly below password; fields disabled with spinner during submit; same generic error for invalid credentials and rate limits.
- Scope follows Phase 1 R1–R3 in `.planning/REQUIREMENTS.md` and `.planning/ROADMAP.md`: login, role-aware navigation/logout, Settings email-only editing, and Admin Standard User account/cap management.
- Stack and SPA interaction patterns follow `01-RESEARCH.md`; visual tokens, preset, font, and icon library are taken from the existing `src/web/components.json`, `src/web/src/index.css`, and web package/lockfile.
- Project constraints in `AGENTS.md` remain binding. R18 is deferred. Container lifecycle and server monitoring are outside this UI contract.
