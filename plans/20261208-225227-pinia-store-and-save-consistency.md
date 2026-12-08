# Move dashboard state to Pinia and make contract saves conflict-safe

## Goal

Stop the dashboard from losing other choices when the palette (or any control) is changed while a save is in flight, and replace the ad-hoc prop-drilled editor with a single Pinia store that owns the contract, its baseline, dirty state, save queue, and save revision.

The user reports: changing the palette resets the other settings. Inspection of the current build shows palette changes preserve state when saves are idle, so the defect is in the **save path**, not the palette handler: `markDirty` returns early while `saving` is true, so a change made during an in-flight save is never scheduled; the older snapshot wins on disk and survives a reload. The fix must make saves serialized, queued, and revision-checked.

## Scope

### In scope

- A failing-first regression test that reproduces the lost-update sequence (change A starts a save, change B arrives while saving, reload must contain both).
- A Pinia store as the single source of truth for dashboard contract state, replacing the hand-rolled editor object and prop drilling.
- A save queue that never drops a change made during an in-flight save, and always saves the latest snapshot after the current request finishes.
- Optimistic concurrency between the dashboard and the CLI server using a contract revision: `ETag`/`If-Match` on `/api/contract`, `412 Precondition Failed` for stale writes, and a merge of locally changed sections instead of discarding the user's edits.
- Regression tests at the store, API-client, server, component, and end-to-end levels.
- A short architecture/quickstart note about the single writer and conflict behaviour.

### Out of scope

- Changing the contract schema or hashing; the revision is HTTP metadata, not contract data.
- Multi-user authentication, presence, or collaborative editing.
- Changing palettes, effects, components, or generated artifact behaviour.
- Rewriting the CLI beyond the contract API route and its tests.
- A full conflict-resolution UI with per-field diffs; section-level merge with a clear warning banner is sufficient.

### Assumptions

- Pinia is the chosen state tool for the Vue 3 dashboard; it becomes a dashboard dependency and `pnpm-lock.yaml` changes.
- The dashboard remains the only writer in normal use; revision checks protect against stale/overlapping writes and external edits.
- The server computes the revision from the current file bytes (SHA-256), so it survives restarts and does not need in-memory state.
- Existing clients without `If-Match` keep working; the dashboard always sends it.
- The contract's lock block is still stripped on save, so any change demotes a locked contract to a draft (existing behaviour).

## Tasks

### Task 1: Reproduce the lost update and pin the failure

- **Objective:** Characterize the reset as a save-race bug with failing tests before changing architecture.
- **Files:**
  - `packages/dashboard/test/save-race.test.ts` (new)
  - `packages/dashboard/src/state/contract.ts` (instrumentation only if needed)
- **Steps:**
  1. Add a test that creates the editor with a known contract, changes typography, starts a save through a mocked `saveContract` that remains pending, then changes the palette while saving; after resolving the first save, assert a follow-up save is scheduled whose payload contains **both** the typography and palette changes.
  2. Add a second test that simulates the reported path end to end at the state level: change every choice, change palette last, flush saves, serialize; assert all choices are still present.
  3. Run the tests and record the failure mode (expected: the palette change is never saved because `markDirty` returns early while `saving` is true; the follow-up payload is missing or absent).
  4. Add a small dev-only diagnostic log behind a flag (for example `window.__SP_DESIGN_DEBUG__`) that prints the serialized payload hash on each save, so a future report can be traced without a debugger.
- **Acceptance Criteria:** At least one test fails on the current implementation for the lost-update reason, and the failure is documented in the commit/test names; no production behaviour is changed yet.
- **Verification:** `pnpm --filter @sp-labs/design-dashboard test` shows the new test failing; the failure message names the missing follow-up save or missing palette choice.

### Task 2: Introduce the Pinia contract store and save queue

- **Objective:** Replace the ad-hoc editor with one store that owns contract state and guarantees the latest snapshot is saved after any in-flight save.
- **Files:**
  - `packages/dashboard/package.json` (add `pinia`)
  - `packages/dashboard/src/main.ts`
  - `packages/dashboard/src/stores/contract.ts` (new)
  - `packages/dashboard/src/state/contract.ts` (remove or reduce to helpers)
  - `packages/dashboard/src/App.vue`
  - `packages/dashboard/src/components/ControlPanel.vue`
  - `packages/dashboard/src/components/LockBar.vue`
  - `packages/dashboard/src/components/LockReview.vue`
  - `packages/dashboard/src/components/PreviewFrame.vue`
  - `packages/dashboard/src/components/controls/*.vue`
  - `packages/dashboard/test/state.test.ts`
  - `packages/dashboard/test/save-race.test.ts`
  - `packages/dashboard/test/controls.test.ts`
  - `packages/dashboard/test/lock.test.ts`
  - `packages/dashboard/test/preview-frame.test.ts`
- **Steps:**
  1. Add `pinia` to dashboard dependencies, install, and register it in `main.ts`; mount tests with a real `createPinia()` (or `@pinia/testing` if needed) rather than a hand-built editor.
  2. Create `useContractStore` with state: `contract`, `baseline`, `etag`, `saving`, `saveError`, `banner`, `reviewOpen`; getters: `locked`, `hash`, `summary`, `changedCategories`; actions: `load`, `choose`, `setStep`, `chooseEffect`, `chooseComponent`, `serialize`, `markSaved`, `markLocked`, `scheduleSave`, `flushSave`, `lock`.
  3. Implement the save queue: keep `saving` and `pending` flags; if a change arrives while saving, mark pending and start exactly one follow-up save after the current request resolves with the **latest** snapshot; never drop a change.
  4. Move the autosave debounce into the store; watch contract sections in the store or App once, not in each component.
  5. Refactor components to use the store (`useContractStore()`) instead of receiving an `editor` prop; keep `RadioCards` presentational.
  6. Keep the generated-preview payload computed from the store, and keep lock/lock-review behaviour identical.
  7. Update all tests to mount with Pinia; port the existing editor tests to store tests, including the regression test from Task 1 (now passing).
- **Acceptance Criteria:** The dashboard still supports every control, summary, lock review, preview payload, and theme switch; changes made during a save are persisted by a follow-up save; tests no longer construct editors by hand; no component receives the editor through props.
- **Verification:** `pnpm --filter @sp-labs/design-dashboard test`, `pnpm --filter @sp-labs/design-dashboard typecheck`, and `pnpm lint` pass; the Task 1 regression test passes.

### Task 3: Add contract revisions and conflict-safe saves

- **Objective:** Prevent stale whole-contract writes from overwriting newer data, and merge local changes when the server has moved ahead.
- **Files:**
  - `packages/cli/src/server.ts`
  - `packages/cli/test/server.test.ts`
  - `packages/dashboard/src/api.ts`
  - `packages/dashboard/src/stores/contract.ts`
  - `packages/dashboard/src/App.vue`
  - `packages/dashboard/test/save-race.test.ts` (conflict cases)
  - `packages/cli/src/config.ts` (only if a shared revision helper is needed)
- **Steps:**
  1. Server `GET /api/contract` returns an `ETag` header with the quoted SHA-256 of the file bytes (and keeps `cache-control: no-store`).
  2. Server `POST /api/contract` reads `If-Match`; when present and different from the current file ETag, respond `412 Precondition Failed` with `{ ok: false, error: 'Contract changed on disk' }` and do not write. Missing `If-Match` keeps the current permissive behaviour.
  3. Successful save returns the new `ETag`; the client stores it as the store's `etag`.
  4. Client `saveContract(contract, etag)` sends `If-Match` and returns the new ETag; API errors preserve status so the store can distinguish 412 from other failures.
  5. On 412, the store fetches the server contract and ETag, then merges **section by section**: for each contract section the user has changed relative to the local baseline (`choices` categories, `effects` categories, `components` categories, `project`, `paths`, `checks`), keep the local value; take everything else from the server. Save the merged contract with the fresh ETag, show a warning banner that the contract changed on disk, and keep the user's local edits.
  6. Keep saves single-flight and ordered: no second POST until the first settles; the follow-up save uses the latest snapshot and latest ETag.
  7. Tests: server returns an ETag, accepts a matching `If-Match`, rejects a stale one with 412 and leaves the file unchanged, and keeps backwards compatibility; store merges on 412 without losing local changes; the queue sends two ordered requests for two rapid changes.
- **Acceptance Criteria:** A stale write cannot silently overwrite a newer contract; local changes survive a 412 via a section merge; saves are ordered and never dropped.
- **Verification:** `pnpm --filter @sp-labs/design-cli test` and `pnpm --filter @sp-labs/design-dashboard test` pass, including the new revision and merge cases.

### Task 4: Prove persistence end to end, document the model, and include the review checkpoint

- **Objective:** Demonstrate the reported sequence and reload persistence in the real dashboard, and document the single-writer/conflict model.
- **Files:**
  - `e2e/dashboard.spec.ts`
  - `e2e/docs/e2e.md`
  - `docs/architecture.md`
  - `docs/quickstart.md`
- **Steps:**
  1. In the Playwright spec, change typography, then the palette, and wait for the draft to be saved; reload the dashboard and assert that **both** the typography and palette selections are still checked and the summary reflects both.
  2. Add a conflict-path check if feasible without opening a second browser tab: modify `design/contract.json` on disk between two saves (through the test's Node process), trigger another choice, and assert the warning banner appears and the local choice survives.
  3. Keep the existing palette, theme, effects, navigation, lock, and drift assertions unchanged.
  4. Document in `docs/architecture.md` that the dashboard owns a Pinia store, saves the whole contract through a single-flight queue with `ETag`/`If-Match`, and merges dirty sections on `412`. Note in `docs/quickstart.md` that a contract changed on disk triggers a merge warning.
  5. Extend `e2e/docs/e2e.md` with the rapid-change-and-reload step.
- **Acceptance Criteria:** The e2e spec fails if the palette change is dropped or the reload loses any choice; the conflict path is covered or explicitly documented as a limitation; documentation matches the implementation.
- **Verification:** `pnpm e2e` passes and `pnpm validate:all` exits 0.

- **Review Checkpoint (required):** After all planned tasks and their verification checks pass, before final validation.
  - **Scope:** Review the implementation against this plan. Base is the repository HEAD at implementation start; candidate is the working tree after Task 4 verification, including untracked files. Included changes: the Pinia store and queue, dashboard component refactor and tests, the ETag/If-Match contract API, merge logic, e2e persistence/conflict coverage, documentation, and the lockfile update. Exclude `node_modules`, `dist`, `.output`, `.nuxt`, coverage, and Playwright reports. Requirements are this plan's Goal, Scope, and every task's Acceptance Criteria.
  - **Execution:** Once the user authorizes implementation, the execution agent automatically invokes `code-review` once with the specified base, candidate, scope, and requirements, unless the user explicitly excludes review. Keep the review read-only. Do not ask for separate approval or wait for the user to invoke it. Do not run unlisted or repeat reviews.
  - **After review:** Record findings and limitations. Fix verified blockers within scope and rerun targeted regression tests and applicable checks. Do not rerun the review automatically. If review cannot be completed or a blocker cannot be fixed within scope, report it and do not mark the checkpoint as passed.

## Final Validation

Run these after every task and its verification have passed:

1. **Full gate:** `pnpm validate:all` exits 0, including lint, typecheck, unit tests, build, e2e, and pack-test; record counts and the Playwright result.
2. **Reported path:** with the dashboard and fixture running, change several settings, then the palette, wait for the draft to save, reload, and confirm every choice survived; repeat with two changes made quickly during a save.
3. **Conflict path:** modify `design/contract.json` externally, change a dashboard control, confirm the warning and that the local choice plus the external sections are both present in the saved file.
4. **Lock flow:** confirm locking, re-locking, the lock receipt, `ARTIFACT_DRIFT`, and `sp-design check` still work; a change still demotes a locked contract to a draft.
5. **Preview:** confirm the live preview still reflects tokens, theme, effects, and components after the refactor, and that the theme switch position and behaviour are unchanged.
6. **State ownership:** confirm no component receives the editor via props, all choices go through the store, and no local copy of the contract remains.
7. **No regressions:** palettes, effects, navigation, README, and generated artifacts still pass; both Nordveria repositories remain untouched.
