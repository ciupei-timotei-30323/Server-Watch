# Phase 1: Auth, Navigation & Account Administration - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md - this log preserves the alternatives considered.

**Date:** 2026-12-22
**Phase:** 1-Auth, Navigation & Account Administration
**Areas discussed:** Login screen and error handling

---

## Login Screen and Error Handling

| Option | Description | Selected |
|--------|-------------|----------|
| Centered card | A compact login card centered in the viewport | |
| Split screen | A visual section paired with the login form | |
| Full-width minimal form | A simple form using the available page width | ✓ |

**User's choice:** Full-width minimal form
**Notes:** No reference or additional brand requirement was supplied.

### Invalid-Credential Error Placement

| Option | Description | Selected |
|--------|-------------|----------|
| Above submit button | Page-level placement near the action | |
| Below password field | Inline placement directly below the password input | ✓ |
| Both in a page alert and inline | Duplicate feedback in two locations | |

**User's choice:** Below password field

### Login Submit Behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Disable submit and show spinner | Submit control is disabled; fields remain editable | |
| Keep submit enabled, show spinner | Submit control remains active during the request | |
| Disable form fields and show spinner | Entire form is disabled while the request is in progress | ✓ |

**User's choice:** Disable form fields and show spinner

### Rate-Limit Feedback

| Option | Description | Selected |
|--------|-------------|----------|
| Separate retry-later message | Explicitly communicates retry timing | |
| Same generic login error | Uses the normal invalid-login message | |
| Field-agnostic inline alert | A generic page/field-independent inline alert | |

**User's choice:** Standard generic login error only
**Notes:** The first-rate-limit choice was corrected to keep credential identity undisclosed and avoid a separate retry-later message.

---

## the agent's Discretion

- Server-side login implementation
- Session lifetime and password validation details
- Exact generic-error copy
- Account, Settings, and Admin account-management implementation details

## Deferred Ideas

None - no out-of-phase ideas were raised.
