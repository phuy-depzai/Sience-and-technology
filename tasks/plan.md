# Implementation Plan: Web audit and targeted hardening

Source spec: user request in this thread

## Overview

Audit and surgically repair the scoped frontend files and `Node-red/FInal.json`, then prepare a safe SQLite migration for the VPS. Firmware is explicitly out of scope.

## Architecture decisions

- Preserve existing URL, HTTP method, and JSON field names; only add CSRF headers/tokens where needed.
- Make browser state authoritative by request generation/current-node checks and aborting superseded requests.
- Treat missing sensor measurements as `null`, and accept partial rows in the ingest path while logging invalid fields.
- Use prepared statements and explicit role checks for sensitive API routes.
- Do not run remote SQL until the remote database and current Node-RED flow are copied to a timestamped backup directory.

## Task list

### Phase 1: Read-only audit
- [ ] Map browser data-loading, polling, WebSocket, and dynamic-render paths.
- [ ] Map all sensitive Node-RED HTTP routes, auth helpers, TOTP, ingest, and database writes.
- [ ] Inspect remote host identity and backup destination without issuing SQL.

### Phase 2: Browser correctness and safety
- [ ] Add request cancellation/generation guards to node/dashboard loads and protect live data from stale polling.
- [ ] Add WebSocket generation guard, payload timestamp ordering, and null-preserving sensor rendering.
- [ ] Harden dynamic HTML rendering, map popup escaping, fetch `r.ok`, 429 handling, and debug page size.
- [ ] Add CSRF token acquisition/attachment and remove sensitive client-side retention/logging.

### Phase 3: Node-RED/API and ingest
- [ ] Add central CSRF/session/role helpers and apply them to sensitive routes without changing contracts.
- [ ] Add TOTP replay protection, setup-secret response restrictions, and stronger reset authentication.
- [ ] Make ingest partial-row safe, log invalid fields, and deduplicate sensor/AQI/status writes.
- [ ] Add bounded pagination/time filters where missing and normalize 401/403/429 responses.

### Phase 4: Remote SQLite migration
- [ ] Create and verify mandatory backups of `data.db` and `Node-red/FInal.json` on VPS.
- [ ] Run an idempotent, transaction-safe schema migration with duplicate preflight and post-checks.

### Checkpoint: after implementation
- [ ] Syntax/JSON checks pass.
- [ ] Focused regression tests pass.
- [ ] Diff is limited to requested web/Node-RED scope plus plan/test artifacts.

## Risks and mitigations

| Risk | Impact | Mitigation |
|---|---:|---|
| Existing DB contains duplicate `(node_id, node_ts)` rows | High | Backup first; preflight duplicate groups; keep one deterministic row before adding the unique index. |
| Existing clients rely on cookies without CSRF headers | High | Keep cookie session contract; obtain token through a same-origin endpoint and only enforce it on unsafe methods. |
| Node-RED nodes execute in a shared global context | Medium | Keep helpers backward-compatible and use small, local changes. |
| Remote credentials/paths differ from repository assumptions | High | Inspect SSH configuration and stop before remote mutation if identity/path cannot be verified. |

## Open questions

- Remote SSH host/user/key are not documented in the repository; derive only from existing SSH config/environment and do not guess credentials.
