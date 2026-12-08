# Design contract tool: visual, locked UI contracts for Nuxt UI projects (v1)

## Implementation Steps

The 13 tasks below are executed in five gated steps. Each step ends with its gate and a written report; the next step starts only after the user's confirmation. The steps group the tasks for execution only: task numbering, each task's acceptance criteria and verification, the Review Checkpoint inside Task 13, and Final Validation are unchanged.

### Step 1 — Foundation and contract (Tasks 1–4)

- **What ships:** working pnpm monorepo; contract schema, presets, and canonical hash; deterministic generators and lock manifest; Nuxt UI adapter with generated sample files.
- **Gate:** `pnpm install && pnpm lint && pnpm typecheck && pnpm test && pnpm build` exits 0, and every Task 1–4 verification passes.
- **Stop:** show the verified `@nuxt/ui` 4.11.1 token table and the generated `generated.css`, `generated.app-config.ts`, and `DESIGN.md` sample for review before any CLI code is built on those assumptions.
- **Evidence:** commands, exit codes, test counts, and the generated sample paths.

### Step 2 — CLI (Tasks 5–7)

- **What ships:** `sp-design init`, `build`, `lock`, `check`, the local dashboard server with its contract API, drift detection, and the opt-in source scans.
- **Gate:** `pnpm lint && pnpm typecheck && pnpm test && pnpm build` exits 0; every Task 5–7 verification passes, including the fixture `check` runs with exit codes 0/1/2.
- **Evidence:** per-command exit codes, the JSON report shape, and the files written to the fixture.

### Step 3 — Dashboard (Tasks 8–10)

- **What ships:** the two-panel dashboard with preset-only controls (select/radio/checkbox/slider, no free text), the versioned preview protocol with the live iframe, and the lock review flow.
- **Gate:** `pnpm lint && pnpm typecheck && pnpm test && pnpm build` exits 0; every Task 8–10 verification passes.
- **Stop:** present the running dashboard for review of appearance and control behavior before the Nuxt bridge and end-to-end work begin.
- **Evidence:** test counts, a screenshot of the dashboard, and a list of every control with its input type.

### Step 4 — Live preview and proof (Tasks 11–12)

- **What ships:** the dev-only Nuxt preview bridge, the fixture Nuxt application, and the Playwright proof that a dashboard control changes the real app's computed style.
- **Gate:** `pnpm e2e` reports one passing spec; `sp-design check --dir examples/nuxt-fixture` exits 0 before the deliberate mutation and 1 after it; the production build contains no preview plugin code.
- **Evidence:** the Playwright output, the before/after `check` exit codes, and the production-safety inspection.

### Step 5 — Packaging and review (Task 13)

- **What ships:** changesets and the release workflow, the bundled CLI tarball, the pack-install test, the community documentation, and the root `validate:all`.
- **Gate:** `pnpm validate:all` exits 0; `npm pack --dry-run --json` lists the dashboard assets; `scripts/pack-test.mjs` succeeds in a clean temporary directory.
- **Review:** after the gate passes, run the single read-only `code-review` described in Task 13's Review Checkpoint, then record findings, fix verified blockers within scope, and run Final Validation.

Between steps, no later task starts, and nothing is committed, pushed, or published without an explicit instruction.

## Goal

Build a shareable tool that lets a human choose a project's interface values visually — colors, typography, spacing rhythm, density, corner treatment, motion, and application-shell composition — while a real project renders the choice live, then lock those choices into a contract that every AI agent and CI gate must obey.

The problem it solves: today a project's visual rules live in prose (`DESIGN_SYSTEM.md`) and in scattered code. The human cannot see the consequence of a choice before it is implemented, and agents can silently drift. This tool makes the choice visual, immediate, and enforceable, per project, without making every project look the same.

v1 targets Nuxt UI projects because the first adopter (`nordveria-gateway-standalone-frontend`, Nuxt 4.5.2 + `@nuxt/ui` 4.11.1) already standardizes on it. The core and CLI remain framework-agnostic; Nuxt UI knowledge lives only in an adapter and a dev-only preview bridge.

## Scope

### In scope

- A pnpm/TypeScript monorepo published as `@sp-labs/design-*` packages with an `sp-design` CLI.
- A versioned contract schema (`design/contract.json`) with curated preset catalogs and a canonical lock hash.
- Deterministic generation of a CSS token layer, a Nuxt UI `app.config.ts` fragment, a human/agent-readable `DESIGN.md`, and a `lock.json` manifest.
- A local dashboard served by the CLI: left panel with only select/radio/checkbox/slider controls, right panel showing the real project in an iframe.
- A dev-only Nuxt module that receives token updates from the dashboard over `postMessage` and applies them live; inert in production builds.
- `check` enforcement: schema validity, lock-hash match, generated-file drift, and an opt-in scan for hardcoded colors and raw `<button>`/`<input>`.
- A fixture Nuxt application and a Playwright end-to-end test proving a dashboard control changes the live app.
- MIT license, GitHub repository as source of truth, npm as distribution, release workflow.

### Out of scope

- Adapters for frameworks other than Nuxt UI (Tailwind-only, Vue, React, plain CSS). The adapter interface is designed for them; only one ships in v1.
- Full page-composition archetypes. v1 covers application-shell composition only (header, navigation, content width, footer); full page archetypes are deferred.
- A hosted or multi-user dashboard; the tool is local and single-user.
- Free-form CSS/value editing. The human chooses from curated presets only; no free-text fields anywhere in the dashboard.
- Applying the tool to `nordveria-gateway-standalone-frontend` or any other existing project. Adoption is a separate, explicitly authorized task.
- Component-level skin authoring beyond what Nuxt UI token/theme configuration supports.

### Assumptions

- Node.js >= 22 is available (development host runs 24.22.2); pnpm >= 10 (host runs 12.4.2).
- An npm scope `@sp-labs` can be created, or package names can be renamed before first publish; names appear only in `packages/*/package.json` and imports.
- `@nuxt/ui` v4 exposes themeable CSS variables and `app.config.ts` settings. The exact variable names must be verified against the installed 4.11.1 package in Task 4 before the adapter is written; do not assume names from memory.
- The project dev server and the dashboard both bind loopback addresses, on different ports, so live theming must use `postMessage`; a parent page cannot restyle a cross-origin iframe directly.
- Every contract choice is enumerable (a preset id + optional numeric step). There is no free-text input.
- The CLI may require a locked contract for `build`; drafts are held in dashboard memory until locked.

### Key decisions

- **TypeScript, ESM only.** The contract is a schema plus deterministic transformations; types prevent silent token/adaptor mistakes and give consumers autocomplete.
- **Core and CLI are framework-agnostic.** Framework knowledge enters only through adapters and the preview bridge, so "use it in every project" stays true.
- **Dashboard is Vite + Vue 3 SPA, not Nuxt and not Nuxt UI.** It is a local editor; SSR and a UI kit dependency would add install weight and couple a neutral tool to one framework.
- **Preview is the real app, not a mock.** The bridge is dev-only and applies contract tokens as CSS custom properties on `document.documentElement`.
- **Lock is tamper-evident.** The lock hash covers the canonicalized choices; every generated file carries the contract hash; `check` fails when the contract, the lock, or the generated files disagree.
- **Enforcement lives in the project.** `check` runs inside `validate:all`; a DSH plugin or skill may point agents at it, but never substitutes for it.

### Contract shape (v1)

```json
{
  "schemaVersion": 1,
  "project": { "name": "string" },
  "choices": {
    "palette": { "id": "preset-id" },
    "typography": { "id": "preset-id" },
    "spacing": { "id": "preset-id", "step": 0 },
    "density": { "id": "preset-id" },
    "radius": { "id": "preset-id", "step": 0 },
    "motion": { "id": "preset-id" },
    "shell": { "id": "preset-id" }
  },
  "paths": {
    "generatedCss": "design/generated.css",
    "generatedAppConfig": "design/generated.app-config.ts",
    "designDoc": "design/DESIGN.md",
    "lockFile": "design/lock.json"
  },
  "checks": {
    "scanHardcodedColors": false,
    "scanRawControls": false,
    "include": ["app/**/*.vue"]
  },
  "lock": { "hash": "sha256:…", "lockedAt": "ISO-8601", "lockedBy": "string" }
}
```

### Generated artifacts

- `design/generated.css` — a `--sp-*` token layer plus Nuxt UI variable mappings, headed by `/* contract: sha256:… */`.
- `design/generated.app-config.ts` — a typed `ui` config fragment to merge into `app.config.ts`; not imported at runtime by the dashboard.
- `design/DESIGN.md` — deterministic, plain-language rules for agents (choices, resulting values, forbidden patterns, preview/lock instructions).
- `design/lock.json` — contract hash, artifact hashes, generator version, lock timestamp.

### Data flow

```
dashboard (Vite SPA, 127.0.0.1:4317)
  │  choice change (select/radio/checkbox/slider)
  ├─► postMessage({v:1,type:'sp-design:apply',tokens:{…}}) ─► Nuxt app iframe (dev only)
  │                                                        └─► preview bridge applies CSS vars
  └─► POST /api/contract (draft) ─► CLI server ─► design/contract.json
Lock ─► POST /api/lock ─► CLI computes hash ─► writes lock + generated files
CI   ─► sp-design check ─► schema + lock + byte-identical regeneration
```

## Tasks

### Task 1: Initialize the pnpm TypeScript monorepo and quality gates

- **Objective:** Create the repository skeleton, shared TypeScript/ESLint/Vitest configuration, license, README, and CI so every later task lands on a working baseline.
- **Files:**
  - `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `eslint.config.mjs`, `vitest.config.ts`, `.gitignore`, `.npmrc`, `LICENSE`, `README.md`
  - `.github/workflows/ci.yml`
- **Steps:**
  1. Create the root `package.json` (private, `"packageManager": "pnpm@12.4.2"`, `"engines": { "node": ">=22" }`) with scripts `lint`, `typecheck`, `test`, `build`, `e2e`, `validate:all`.
  2. Add `pnpm-workspace.yaml` with `packages/*` and `examples/*`.
  3. Add `tsconfig.base.json` with `strict`, `module: NodeNext`, `target: ES2023`, `verbatimModuleSyntax`, and path aliases for `@sp-labs/design-core` and `@sp-labs/design-adapter-nuxt-ui`.
  4. Add flat ESLint config for TypeScript and Vue, and a Vitest root config using per-package projects.
  5. Add the MIT `LICENSE` (copyright ScalePath Labs) and a README stating the problem, the v1 scope, and that the tool is framework-neutral with a Nuxt UI adapter.
  6. Add `.github/workflows/ci.yml` running `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` on push and pull request.
  7. Add `.gitignore` for `node_modules`, `dist`, `.output`, `coverage`, `playwright-report`, `*.tgz`.
- **Acceptance Criteria:** A fresh clone installs, and all four root scripts succeed with no packages yet. CI workflow parses and runs the same commands. License and README exist and state the v1 scope.
- **Verification:** `pnpm install && pnpm lint && pnpm typecheck && pnpm test && pnpm build` exits 0. `pnpm exec eslint --print-config README.md` is not required; `pnpm lint` covering only source files exits 0.

### Task 2: Implement the contract schema, preset catalogs, and canonical hash in `core`

- **Objective:** Define the single source of truth for what a contract contains and how it is validated and hashed.
- **Files:**
  - `packages/core/package.json`, `packages/core/tsconfig.json`
  - `packages/core/src/index.ts`, `packages/core/src/schema.ts`, `packages/core/src/presets.ts`, `packages/core/src/hash.ts`
  - `packages/core/test/schema.test.ts`, `packages/core/test/hash.test.ts`, `packages/core/test/presets.test.ts`
- **Steps:**
  1. Define zod schemas for `Contract`, `Choices`, `Paths`, `Checks`, and `Lock`, exporting inferred types.
  2. Enforce `schemaVersion: 1`, reject unknown top-level keys, and reject a `lock` whose value does not match `/^sha256:[0-9a-f]{64}$/`.
  3. Add preset catalogs: at least three palettes, three typography pairs, three spacing rhythms (each with 3–5 steps), three densities, three radius treatments (each with 3–5 steps), three motion levels, and three shell archetypes. Each preset carries `id`, `label`, and `values` used by generators, plus a short `summary` for the human-facing review.
  4. Implement `canonicalize(choices)` that sorts keys and drops presence-only fields, and `hashChoices(choices)` returning `sha256:<hex>`.
  5. Export a `validateContract(value)` that returns a discriminated result `{ ok: true, contract } | { ok: false, issues }` where each issue has a JSON path and message.
  6. Write tests covering a valid example, an unknown key, an out-of-range step, an invalid hash, key-order independence of the hash, and preset catalog minimum counts.
- **Acceptance Criteria:** All schemas and presets compile under `strict`. The hash is identical for objects whose keys are inserted in different orders and differs when any choice changes. Invalid contracts produce issues with stable paths.
- **Verification:** `pnpm --filter @sp-labs/design-core test` reports all tests passing, including the key-order and rejection cases.

### Task 3: Implement deterministic generation and the lock manifest in `core`

- **Objective:** Turn a locked contract into byte-stable artifacts and a manifest that proves which contract produced them.
- **Files:**
  - `packages/core/src/generate.ts`, `packages/core/src/lock.ts`, `packages/core/src/errors.ts`
  - `packages/core/test/generate.test.ts`, `packages/core/test/lock.test.ts`
- **Steps:**
  1. Define an `Adapter` interface: `id`, `generateCss(contract)`, `generateAppConfig(contract)`, `generateDesignDoc(contract)`, each returning `{ path, content }`.
  2. Implement `generateAll(contract, adapters)` that validates the contract, requires a lock, delegates to the adapter, sorts outputs by path, and returns artifacts plus a recomputed content hash per artifact.
  3. Write each output with a trailing newline and Unix line endings only; ensure no timestamps, random ids, or environment paths enter the content.
  4. Implement `createLock(contract)` and `verifyLock(contract)`; `verifyLock` returns the first mismatch as a typed error (`LOCK_HASH_MISMATCH`, `ARTIFACT_DRIFT`, `CONTRACT_NOT_LOCKED`).
  5. Write tests for determinism (same contract twice produces identical bytes), drift detection when an artifact is edited, and lock-hash mismatch when a choice changes after locking.
- **Acceptance Criteria:** Two consecutive generations of the same contract are byte-identical. Editing a generated file makes `verifyLock` fail with `ARTIFACT_DRIFT`. Changing a choice after locking fails with `LOCK_HASH_MISMATCH`.
- **Verification:** `pnpm --filter @sp-labs/design-core test` passes. A manual run of `generateAll` twice into two temp dirs followed by `diff -r` reports no differences.

### Task 4: Implement the Nuxt UI adapter against verified v4 variables

- **Objective:** Map contract choices onto the real Nuxt UI 4.11.1 theme surface, producing the CSS layer, `app.config.ts` fragment, and agent-readable rules.
- **Files:**
  - `packages/adapter-nuxt-ui/package.json`, `packages/adapter-nuxt-ui/tsconfig.json`
  - `packages/adapter-nuxt-ui/src/index.ts`, `src/token-map.ts`, `src/css.ts`, `src/app-config.ts`, `src/design-md.ts`
  - `packages/adapter-nuxt-ui/docs/nuxt-ui-tokens.md`
  - `packages/adapter-nuxt-ui/test/*.test.ts`, `packages/adapter-nuxt-ui/test/fixtures/contract.json`, `test/fixtures/expected/*`
- **Steps:**
  1. Install `@nuxt/ui@4.11.1` in a scratch directory (do not modify any existing project) and inspect the theme source to record the actual CSS variable names for colors, radius, and spacing, plus the supported `app.config.ts` `ui` keys. Write the verified list into `docs/nuxt-ui-tokens.md` with the package version that produced it.
  2. Implement `token-map.ts` mapping `--sp-*` contract variables and Nuxt UI variables; if a chosen property has no verified Nuxt UI variable, emit only the `--sp-*` layer and document the gap rather than inventing a variable name.
  3. Implement `css.ts` emitting `:root { … }` plus a `[data-theme="dark"]` block only when the palette preset defines dark values; header comment carries the contract hash.
  4. Implement `app-config.ts` emitting the `ui.colors` and supported `ui` keys as a typed fragment, with a comment stating it is generated and must be merged, not imported at runtime.
  5. Implement `design-md.ts` emitting deterministic sections: choices table, generated values, shell rules, forbidden patterns, and the exact commands to preview, lock, and check.
  6. Snapshot-test the three generated files for the fixture contract and assert the CSS contains only verified variable names from `docs/nuxt-ui-tokens.md`.
- **Acceptance Criteria:** Generated CSS references only variables documented as verified for `@nuxt/ui` 4.11.1. The adapter is deterministic and produces the three expected fixture outputs. The token-map documentation records the exact source inspected.
- **Verification:** `pnpm --filter @sp-labs/design-adapter-nuxt-ui test` passes, including the snapshot comparisons and the "only verified variables" assertion.

### Task 5: Build the CLI skeleton with `init`, `build`, `lock`, and `check`

- **Objective:** Give the tool a real command surface with stable exit codes and a machine-readable report.
- **Files:**
  - `packages/cli/package.json` (bin `sp-design`), `packages/cli/tsconfig.json`
  - `packages/cli/src/index.ts`, `src/cli.ts`, `src/config.ts`, `src/commands/init.ts`, `src/commands/build.ts`, `src/commands/lock.ts`, `src/commands/check.ts`
  - `packages/cli/test/commands.test.ts`, `packages/cli/test/fixtures/project/…`
- **Steps:**
  1. Implement argument parsing without a framework: global `--dir`, `--json`, `--help`, `--version`; per-command flags.
  2. `init` writes `design/contract.json` with defaults for a named project and exits 0; refuse to overwrite an existing contract unless `--force`.
  3. `build` requires a locked contract, writes all generated artifacts, and prints the artifact list; `--check` verifies instead of writing.
  4. `lock` recomputes `hashChoices`, writes the `lock` block plus `lock.json`, and prints the hash; `--yes` is required for non-interactive use.
  5. `check` runs schema validation, `verifyLock`, and regeneration comparison; exits 0 on success, 1 on contract/drift failures, 2 on usage errors; `--json` prints `{ ok, issues: [{ code, path, message }] }`.
  6. Write tests invoking the CLI through its built entry point in a temp directory for each exit path.
- **Acceptance Criteria:** All four commands work on the fixture project; exit codes match the specification; `--json` output validates against the documented shape.
- **Verification:** `pnpm --filter @sp-labs/design-cli test` passes. Manual: `node packages/cli/dist/index.js check --dir examples/fixture --json` on a drifted fixture exits 1 and prints an `ARTIFACT_DRIFT` issue.

### Task 6: Serve the dashboard from the CLI with a local contract API

- **Objective:** Let `sp-design design` open the dashboard and exchange draft/lock state with the project.
- **Files:**
  - `packages/cli/src/commands/design.ts`, `packages/cli/src/server.ts`, `packages/cli/src/api.ts`
  - `packages/cli/test/server.test.ts`
- **Steps:**
  1. Serve prebuilt dashboard assets from `packages/dashboard/dist` at `127.0.0.1:4317` (port configurable with `--port`); bind loopback only.
  2. Implement `GET /api/contract` returning the current contract and `POST /api/contract` validating a draft against the schema before writing.
  3. Implement `POST /api/lock` computing the hash, writing the lock and generated files, and returning `{ hash, artifacts }`.
  4. Implement `POST /api/preview-url` to record the project dev URL used by the iframe, and `GET /api/health`.
  5. Open the browser after the server is listening unless `--no-open`; log the URL and the project URL.
  6. Reject requests without a same-origin `Origin`/`Host` match on loopback and cap the request body at 1 MB.
- **Acceptance Criteria:** The server serves the dashboard, validates drafts, locks, and refuses non-loopback bind. A draft with an invalid choice returns 400 and writes nothing.
- **Verification:** `pnpm --filter @sp-labs/design-cli test` passes. Manual: `sp-design design --no-open --port 4317` then `curl -s 127.0.0.1:4317/api/health` returns `{ "ok": true }`.

### Task 7: Enforce drift and optional source scans in `check`

- **Objective:** Make the contract enforceable by CI and catch the two most common drift patterns in projects.
- **Files:**
  - `packages/cli/src/commands/check.ts` (extend), `packages/cli/src/scan.ts`, `packages/cli/src/report.ts`
  - `packages/cli/docs/check.md`, `packages/cli/test/scan.test.ts`
- **Steps:**
  1. Implement the scan for hardcoded hex colors (`#[0-9a-fA-F]{3,8}`) in files matched by `checks.include`, excluding the `design/` directory.
  2. Implement the scan for raw `<button` and `<input` outside an allowlist configured in `checks.allow` (empty by default).
  3. Gate both scans behind `checks.scanHardcodedColors` / `checks.scanRawControls` so adopters opt in explicitly.
  4. Emit a stable report: `{ ok, issues: [{ code, path, line, message }] }`, with codes `SCHEMA_INVALID`, `CONTRACT_NOT_LOCKED`, `LOCK_HASH_MISMATCH`, `ARTIFACT_DRIFT`, `HARDCODED_COLOR`, `RAW_CONTROL`.
  5. Document wiring into a project's `validate:all` with an exact script example and expected output.
- **Acceptance Criteria:** A drifted artifact and a hardcoded color each produce the correct code and exit 1. Scans stay disabled when the contract flags are false. Report ordering is deterministic by path then line.
- **Verification:** `pnpm --filter @sp-labs/design-cli test` passes, including fixtures for each issue code; `docs/check.md` shows the `validate:all` snippet.

### Task 8: Build the dashboard shell and the preset-only control panel

- **Objective:** Deliver the human-facing editor with controls limited to selection, checkboxes, and sliders — no free-text entry.
- **Files:**
  - `packages/dashboard/package.json`, `index.html`, `vite.config.ts`
  - `src/main.ts`, `src/App.vue`, `src/styles.css`, `src/state/contract.ts`
  - `src/components/ControlPanel.vue`, `src/components/controls/{PaletteControl,TypographyControl,SpacingControl,DensityControl,RadiusControl,MotionControl,ShellControl}.vue`
  - `test/controls.test.ts`
- **Steps:**
  1. Build a two-column layout: left control rail, right preview region, bottom lock bar placeholder.
  2. For each category render preset cards or segmented options with a one-line summary and a live specimen (swatches for palette, type sample for typography, spacing bars, radius squares, motion demo, shell wireframe).
  3. Use `<input type="radio">`, `<button role="radio">` groups, checkboxes, and `<input type="range">` with steps derived from the preset catalog; add no `<input type="text">` or `<textarea>` anywhere.
  4. Keep state in a `ContractEditor` store: current choices, dirty flag, derived hash placeholder.
  5. Ensure focus-visible styles, arrow-key navigation within radio groups, and `aria-live` announcement of the selected preset's summary.
  6. Test with `@vue/test-utils` that every category renders, that selecting a preset updates the store, and that no text input exists in the DOM.
- **Acceptance Criteria:** All seven categories are present; each is operable without typing; the DOM contains no text input or textarea; the store updates and marks the draft dirty.
- **Verification:** `pnpm --filter @sp-labs/design-dashboard test` passes, including the "no text inputs" assertion and radio keyboard behavior.

### Task 9: Implement the versioned preview protocol and live iframe

- **Objective:** Make the real project update as the human chooses, without a build step.
- **Files:**
  - `packages/core/src/protocol.ts`, `packages/core/test/protocol.test.ts`
  - `packages/dashboard/src/preview/PreviewFrame.vue`, `src/preview/bridge.ts`, `test/preview.test.ts`
- **Steps:**
  1. Define messages: `sp-design:hello`, `sp-design:ready`, `sp-design:apply` with `{ v: 1, tokens, choices }`, and a `parseMessage` guard that rejects unknown versions and shapes.
  2. In the dashboard, load the project URL in an iframe, post `apply` on every change throttled with `requestAnimationFrame`, and post to the iframe only after `ready`.
  3. Show connection state (`waiting`, `connected`, `error`) and a retry button; never post to a window other than the iframe's `contentWindow`.
  4. Include viewport buttons (desktop/tablet/mobile) that resize the iframe only.
  5. Test `parseMessage` for every accepted and rejected shape, and test the dashboard bridge with a fake window to assert the throttle collapses rapid updates into one message per frame.
- **Acceptance Criteria:** The protocol is versioned and rejects malformed messages; the dashboard sends only to the iframe; connection state is visible; rapid slider movement does not flood messages.
- **Verification:** `pnpm --filter @sp-labs/design-core test` and `pnpm --filter @sp-labs/design-dashboard test` pass, including protocol rejection and throttle tests.

### Task 10: Implement the lock review and lock flow

- **Objective:** Turn the human's visual choice into a deliberate, tamper-evident lock with a readable summary.
- **Files:**
  - `packages/dashboard/src/components/LockBar.vue`, `src/components/LockReview.vue`, `test/lock.test.ts`
- **Steps:**
  1. Implement a review panel that lists every choice, its preset summary, and a plain-language paragraph describing the resulting interface ("This project uses a green primary palette, Public Sans, comfortable spacing, …").
  2. Require the review to be opened before the Lock button enables.
  3. On lock, `POST /api/lock`, then display the returned hash, timestamp, and artifact list; disable Lock while the draft is clean.
  4. For a re-lock, require the reviewer to tick a checkbox confirming the change affects every future UI contribution before the action enables.
  5. Show a diff summary of changed choices when a lock already exists.
  6. Test the enablement rules, the review content generation, and the re-lock confirmation.
- **Acceptance Criteria:** Locking is impossible without opening the review; re-locking requires the explicit confirmation checkbox; the hash and artifact list are shown after locking; the diff lists only changed categories.
- **Verification:** `pnpm --filter @sp-labs/design-dashboard test` passes, including the lock-disabled and re-lock-confirmation cases.

### Task 11: Build the dev-only Nuxt preview bridge

- **Objective:** Apply dashboard tokens to the real Nuxt app in development and remain absent from production.
- **Files:**
  - `packages/nuxt-preview/package.json`, `src/module.ts`, `src/runtime/plugin.client.ts`, `src/runtime/apply-tokens.ts`
  - `packages/nuxt-preview/test/module.test.ts`, `test/apply-tokens.test.ts`
- **Steps:**
  1. Implement a Nuxt module that registers a client-only plugin only when `nuxt.options.dev` is true; in production it must register nothing.
  2. Accept an `origin` option (default `http://127.0.0.1:4317`) and reject messages whose `event.origin` does not match; do not use `"*"` for sending anything back.
  3. On `sp-design:apply`, validate with `parseMessage`, set each token on `document.documentElement.style`, and post `sp-design:ready` after applying.
  4. Keep an internal map of previously applied properties so removed tokens are cleared on the next apply.
  5. Tests: simulate `message` events with allowed and disallowed origins, assert `style.setProperty` calls, and assert the plugin export list is empty in a production-like config.
- **Acceptance Criteria:** No plugin is registered outside dev. Messages from a disallowed origin are ignored. Applying tokens mutates only the documented CSS properties. `sp-design:ready` is posted after the first apply.
- **Verification:** `pnpm --filter @sp-labs/design-nuxt-preview test` passes, including the production-exclusion and origin-rejection cases.

### Task 12: Add the fixture Nuxt app and the end-to-end proof

- **Objective:** Prove the whole loop on a real Nuxt UI app: choose, preview live, lock, generate, and enforce.
- **Files:**
  - `examples/nuxt-fixture/package.json`, `nuxt.config.ts`, `app.vue`, `app/assets/css/main.css`, `pages/index.vue`, `pages/form.vue`, `app.config.ts`
  - `e2e/playwright.config.ts`, `e2e/dashboard.spec.ts`
  - `e2e/docs/e2e.md`
- **Steps:**
  1. Create a minimal Nuxt 4 fixture with `@nuxt/ui`, two pages (a content page and a form page using real buttons and inputs), and the preview module wired in dev.
  2. Install Playwright with Chromium; start the fixture dev server on 4170 and the dashboard on 4317 from the test harness.
  3. Test flow: open the dashboard, select a palette radio, assert the iframe's `--sp-primary` computed value changed and matches the preset; move the spacing slider, assert the computed value changed.
  4. Lock in the UI, assert `design/lock.json` and the three generated files exist and `sp-design check` exits 0.
  5. Mutate a generated file and assert `sp-design check` exits 1 with `ARTIFACT_DRIFT`; restore it.
  6. Document the exact commands in `e2e/docs/e2e.md`.
- **Acceptance Criteria:** The Playwright test passes headlessly and demonstrates a real computed-style change in the iframe. Lock creates the expected artifacts. Drift is detected and reported with the correct code.
- **Verification:** `pnpm e2e` reports one passing spec. `node packages/cli/dist/index.js check --dir examples/nuxt-fixture` exits 0 before the mutation and 1 after it.

### Task 13: Package, publish, and document the tool for the community; include the review checkpoint

- **Objective:** Make the tool installable by others from npm, reproducible from GitHub, and usable without reading the source.
- **Files:**
  - `.changeset/config.json`, `.github/workflows/release.yml`
  - `docs/{README,quickstart,contract-reference,enforcement,architecture}.md`
  - `scripts/pack-test.mjs`, `scripts/verify-pack.test.ts`
- **Steps:**
  1. Configure changesets for the five packages and a release workflow that publishes on `v*` tags with `NPM_TOKEN` and `--provenance`.
  2. Bundle the built dashboard into the CLI package and assert the published tarball contains it (`npm pack --dry-run --json`).
  3. Add `pack-test.mjs`: pack the CLI and adapters, install them into a temporary project, run `sp-design --version` and `sp-design init`, then `sp-design build` against a locked fixture; fail on any non-zero exit.
  4. Write the docs: install, quickstart (init → design → lock → build → check), contract reference with every preset id, enforcement instructions for `validate:all`, and an architecture note stating why the core is framework-neutral and where Nuxt UI enters.
  5. Add `validate:all` to the root `package.json` running lint, typecheck, test, build, e2e, and pack-test in that order.
- **Acceptance Criteria:** A tarball installs and runs outside the monorepo. Docs cover every command and every preset id. `validate:all` runs the full pipeline and exits 0. Release workflow publishes only from tags.
- **Verification:** `pnpm validate:all` exits 0. `npm pack --dry-run --json` for the CLI lists the dashboard `dist` files. `scripts/pack-test.mjs` prints each step's command and exit code.

- **Review Checkpoint (required):** After all planned tasks and their verification checks pass, before final validation.
  - **Scope:** Review the whole repository from the initial commit to the implementation candidate: all new files under `packages/`, `examples/`, `e2e/`, `docs/`, `scripts/`, and the root configuration. Include untracked in-scope files. Exclude generated `node_modules`, `dist`, `.output`, `coverage`, and Playwright reports. Requirements are this plan's Goal, Scope, and task Acceptance Criteria. Base is the repository's first commit; candidate is the working tree after Task 13 verification.
  - **Execution:** Once the user authorizes implementation, the execution agent automatically invokes `code-review` once with the specified base, candidate, scope, and requirements, unless the user explicitly excludes review. Keep the review read-only. Do not ask for separate approval or wait for the user to invoke it. Do not run unlisted or repeat reviews.
  - **After review:** Record findings and limitations. Fix verified blockers within scope and rerun targeted regression tests and applicable checks. Do not rerun the review automatically. If review cannot be completed or a blocker cannot be fixed within scope, report it and do not mark the checkpoint as passed.

## Final Validation

Run these end-to-end checks after every task and its verification have passed:

1. **Full gate:** `pnpm install --frozen-lockfile && pnpm validate:all` exits 0; record the output and the list of test counts.
2. **Human loop:** start `examples/nuxt-fixture` (`pnpm --filter nuxt-fixture dev`, port 4170) and `sp-design design --port 4317`; select a palette, typography pair, spacing step, density, radius, motion level, and shell; confirm the iframe updates each time and that no control requires typing.
3. **Lock and regenerate:** lock from the dashboard; confirm `design/contract.json` is locked, `design/lock.json` and the three generated files exist, and `sp-design check` exits 0.
4. **Tamper checks:** edit `design/generated.css` → `check` exits 1 with `ARTIFACT_DRIFT`; change a choice in `contract.json` → `check` exits 1 with `LOCK_HASH_MISMATCH`; restore both and confirm exit 0.
5. **Production safety:** build the fixture (`pnpm --filter nuxt-fixture build`) and confirm the production output contains no preview plugin code and no listener for `sp-design:*` messages.
6. **Distribution:** `scripts/pack-test.mjs` installs the packed packages into a clean temporary directory, and `sp-design init`, `build`, and `check` succeed there.
7. **No foreign changes:** `git -C /home/vedat/Documents/projects/nordveria/nordveria-gateway-standalone-frontend status --porcelain` is empty, proving the work did not touch an existing project.
