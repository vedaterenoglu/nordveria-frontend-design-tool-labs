# Add a navigation bar component and hand cursors on interactive elements

## Goal

Start a reusable component layer in the design contract with a **glass navigation bar**, and fix the interaction cue that hovering a button must show a **hand cursor**.

The navbar is semi-transparent, carries a left-to-right palette gradient, and gives its items hover, spotlight, and lift behaviour. Colours and motion come from the active palette and effect choices, so every future project inherits the same designed navigation without rebuilding it. The component rules use stable markup hooks and plain CSS, keeping the tool framework-agnostic.

## Scope

### In scope

- A new optional `components` section with one component category: `navigation`.
- One navigation preset, `glass-gradient`, plus an explicit `none` default.
- A generated `design/components.css` keyed to `[data-sp-nav]` and `[data-sp-nav-item]`:
  - semi-transparent surface with backdrop blur,
  - left-to-right palette gradient (light and dark variants),
  - a solid fallback when `backdrop-filter` is unsupported,
  - item hover: hand cursor, lift, and tint,
  - pointer spotlight using the existing `--sp-pointer-x`/`--sp-pointer-y` variables,
  - `focus-visible` rings, hover-capable-pointer guard, and reduced-motion guard.
- A universal interaction base rule so enabled buttons, `[role="button"]`, and `[data-sp-hover]` elements use `cursor: pointer`; disabled buttons keep a non-hand cursor.
- Tracker support for `[data-sp-nav]` in the generated interaction script and the dev preview bridge.
- Dashboard Components control, contract state, summary, lock review, and tests.
- Live preview support through the protocol, fixture navbar markup, Playwright proof, documentation, and generated `DESIGN.md` guidance.
- Fixture artifact regeneration and a documented upgrade note: this release adds a generated artifact and changes how locks are validated after upgrading.

### Out of scope

- Navigation behaviour: sticky/scroll logic, mobile menu toggling, active-route handling, dropdowns, or accessibility behaviour beyond focus rings and semantic markup guidance.
- Vue/React components, a component runtime, or a JS framework dependency.
- More than one navbar visual variant or more than one component category in this change.
- Changing palettes, typography, spacing, effects, or shell choices.

### Assumptions

- `components` is optional. Contracts without it keep their previous hash and generate a `components.css` containing only the interaction base rule.
- `navigation` presets are `none` (default) and `glass-gradient`; a `none` choice generates no navbar rules.
- The interaction tracker remains the single optional script at `design/effects.js`; it is emitted when the pointer spotlight **or** the navigation component is enabled, and tracks both `[data-sp-pointer]` and `[data-sp-nav]`.
- The cursor rule is intentionally universal. It applies whether or not effects are enabled, and does not depend on the hover preset.
- Existing generated artifacts change because `components.css` is new and the lock manifest gains it. Downstream projects must rebuild and re-lock after upgrading; the fixture is regenerated in this plan.

### Contract and artifact changes

```json
"components": {
  "navigation": { "id": "glass-gradient" }
}
```

`paths` gains optional `componentsCss`, defaulting to `design/components.css`.

Markup contract:

```html
<header data-sp-nav>
  <nav>
    <a data-sp-nav-item href="/">Home</a>
    <a data-sp-nav-item href="/work">Work</a>
  </nav>
</header>
```

### Hash compatibility

`hashContract` currently hashes choices only when `effects` is absent. Extend it to canonicalize `{ choices, effects?, components? }` when either optional section exists, and keep the historical choices-only hash when both are absent. No existing contract changes hash.

## Tasks

### Task 1: Add the components schema, navigation preset, and hash input

- **Objective:** Define the navigation component as validated contract data without breaking existing contracts.
- **Files:**
  - `packages/core/src/schema.ts`
  - `packages/core/src/presets.ts`
  - `packages/core/src/hash.ts`
  - `packages/core/src/validate.ts`
  - `packages/core/test/components.test.ts` (new)
  - `packages/core/test/hash.test.ts`
- **Steps:**
  1. Add `navigationSchema` (`choiceSchema`, no steps) and optional `componentsSchema` (`{ navigation: choiceSchema }`) on `contractSchema`; add optional `componentsCss` to `pathsSchema`.
  2. Add a `navigation` preset catalogue: `none` ("No navigation component styling") and `glass-gradient` ("A translucent bar with a left-to-right gradient, hover lift, and pointer spotlight").
  3. Export `ComponentCategory`, `Components`, `DEFAULT_COMPONENTS`, `COMPONENT_CATEGORIES`, and `resolveComponents(contract)`; extend `PresetCategory` with the navigation category.
  4. Validate a present navigation choice against its catalogue and reject `step`.
  5. Extend `hashContract`: canonicalize `{ choices, effects, components }` with only the present optional sections; return `hashChoices` when both are absent. Update `createLock`/`applyLock`/`verifyLock`/`validateContract` call sites as needed.
  6. Tests: legacy hashes unchanged; adding or changing navigation changes the hash; unknown navigation ids and steps are rejected; defaults resolve to `none`.
- **Acceptance Criteria:** Existing contracts keep their hashes; a contract with `components.navigation` validates, hashes over it, and rejects invalid choices.
- **Verification:** `pnpm --filter @sp-labs/design-core test` passes, including the new component cases and unchanged legacy hashes.

### Task 2: Generate the cursor rule and navigation stylesheet

- **Objective:** Emit the universal hand-cursor rule and a deterministic `components.css` for the glass navbar.
- **Files:**
  - `packages/adapter-nuxt-ui/src/effects.ts` (tracker selector and emission condition)
  - `packages/adapter-nuxt-ui/src/components.ts` (new)
  - `packages/adapter-nuxt-ui/src/index.ts`
  - `packages/core/src/generate.ts`
  - `packages/adapter-nuxt-ui/src/design-md.ts`
  - `packages/adapter-nuxt-ui/test/components.test.ts` (new)
  - `packages/adapter-nuxt-ui/test/fixtures/expected/components.css` (new)
  - `packages/adapter-nuxt-ui/test/fixtures/expected/DESIGN.md`
  - `packages/adapter-nuxt-ui/test/effects.test.ts`
- **Steps:**
  1. Extend `Adapter` with optional `generateComponentsCss(contract)`; `generateAll` collects it like the effects artifacts.
  2. Implement `generateComponentsCss`: always emit a header plus the interaction base rule
     `button:not(:disabled), [role="button"]:not([aria-disabled="true"]), [data-sp-hover] { cursor: pointer; }`
     and a disabled override; when navigation is `glass-gradient`, append the navbar rules.
  3. Navbar rules: `[data-sp-nav]` gets the light/dark left-to-right gradient, `backdrop-filter: blur(14px) saturate(140%)`, the vendor-prefixed property, a subtle border, and an `@supports not (backdrop-filter: blur(1px))` fallback with higher alpha. `[data-sp-nav-item]` gets relative positioning, hand cursor, transition, `@media (hover: hover)` lift + tint, a spotlight pseudo-element using the pointer variables, and `focus-visible` outline. Add a `prefers-reduced-motion` block that disables transforms/transitions.
  4. Update the tracker: match `[data-sp-pointer], [data-sp-nav]`, and emit `design/effects.js` when pointer is `spotlight` **or** navigation is not `none`.
  5. Extend the generated `DESIGN.md` with the navigation choice, required markup hooks, the cursor rule, and the read-only list including `components.css` and `effects.js`.
  6. Regenerate the fixture artifacts (`sp-design build`), then update the expected `DESIGN.md` and add the expected `components.css` fixture; keep existing `generated.css`/`generated.app-config.ts`/`effects.css` fixture expectations unchanged except where this plan intentionally changes them.
  7. Tests: base rule always present; nav rules only for `glass-gradient`; gradient contains `linear-gradient(90deg`; backdrop filter, fallback, hover media, reduced-motion, and pointer variables present; tracker selector covers both hooks; deterministic bytes; DESIGN.md names the component.
- **Acceptance Criteria:** Every contract generates a `components.css`; the cursor rule appears once; the glass navbar CSS is complete and accessible; the interaction script is emitted when needed and tracks both hooks; generation is deterministic.
- **Verification:** `pnpm --filter @sp-labs/design-adapter-nuxt-ui test` and `pnpm --filter @sp-labs/design-cli test` pass; the CLI writes `design/components.css` and records it in `lock.json`.

### Task 3: Add the Components control to the dashboard

- **Objective:** Let the human choose the navigation preset visually, with the same no-typing rules as every other control.
- **Files:**
  - `packages/dashboard/src/state/contract.ts`
  - `packages/dashboard/src/components/ControlPanel.vue`
  - `packages/dashboard/src/components/controls/NavigationControl.vue` (new)
  - `packages/dashboard/src/components/LockReview.vue`
  - `packages/dashboard/src/styles.css`
  - `packages/dashboard/test/controls.test.ts`
  - `packages/dashboard/test/state.test.ts`
- **Steps:**
  1. Extend the editor with `component(category)`, `chooseComponent(category, id)`, resolved defaults, change tracking, and a summary clause naming the navigation choice.
  2. Serialize `components` only when the human changes it, so legacy contracts stay component-free until touched.
  3. Add a "Components" group with a Navigation control: `None` and `Glass gradient` cards, each with a small preview (translucent bar with a left-to-right gradient).
  4. Include component rows in `LockReview` with the selected label and a real detail value.
  5. Tests: Navigation group renders two options, choosing `glass-gradient` updates the contract/summary and marks the change, no text inputs are introduced, and legacy contracts remain unchanged until selection.
- **Acceptance Criteria:** The dashboard exposes the navigation preset, updates the contract and summary, and keeps the no-typing rule.
- **Verification:** `pnpm --filter @sp-labs/design-dashboard test` passes and `pnpm lint` accepts the new SFC.

### Task 4: Preview the navigation component live

- **Objective:** Show the navbar and cursor rule in the previewed app immediately, without rebuilding.
- **Files:**
  - `packages/core/src/protocol.ts`
  - `packages/core/test/protocol.test.ts`
  - `packages/dashboard/src/preview/payload.ts`
  - `packages/dashboard/test/payload.test.ts`
  - `packages/nuxt-preview/src/runtime/apply-tokens.ts`
  - `packages/nuxt-preview/test/apply-tokens.test.ts`
- **Steps:**
  1. Add optional `componentsCss` (string, maximum 65 536 characters) to `ApplyMessage`; reject wrong types and oversized values.
  2. Include `generateComponentsCss(editor.state.contract).content` in every payload.
  3. In the bridge, maintain one `<style data-sp-design-components>` element: create or update it, clear it on an empty string, and remove it on teardown.
  4. Extend the bridge pointer tracker to update variables for the closest `[data-sp-pointer]` **or** `[data-sp-nav]` element.
  5. Tests: protocol accepts/rejects; bridge injects, updates, clears, and removes the components style; the tracker sets variables for a nav element and still respects reduced motion.
- **Acceptance Criteria:** Choosing the navbar updates the preview immediately; the cursor rule and navbar styles are injected once; the nav spotlight follows the pointer without new runtime dependencies.
- **Verification:** `pnpm --filter @sp-labs/design-core test`, `pnpm --filter @sp-labs/design-dashboard test`, and `pnpm --filter @sp-labs/design-nuxt-preview test` pass.

### Task 5: Prove the navbar and cursor end to end, document them, and include the review checkpoint

- **Objective:** Demonstrate the component and interaction rule in the real app and document adoption.
- **Files:**
  - `examples/nuxt-fixture/app/app.vue`
  - `examples/nuxt-fixture/app/assets/css/main.css`
  - `examples/nuxt-fixture/design/*` (regenerated artifacts)
  - `e2e/dashboard.spec.ts`
  - `e2e/docs/e2e.md`
  - `docs/contract-reference.md`
  - `docs/architecture.md`
  - `docs/quickstart.md`
- **Steps:**
  1. Add the navbar markup to the fixture using the hooks, and import `design/components.css` from `main.css`.
  2. In the Playwright spec, choose `Glass gradient` and assert:
     - the navbar's computed `background-image` contains `linear-gradient` and its `backdrop-filter` contains `blur`;
     - a nav item transitions/transforms on hover (lift);
     - moving the pointer over the navbar sets `--sp-pointer-x`;
     - the primary button's computed `cursor` is `pointer`.
  3. Keep the existing palette, theme, effects, spacing, lock, and drift assertions; the lock receipt must include `design/components.css`, and `sp-design check` must pass.
  4. Document the `components` schema, the two navigation ids, the markup contract, the cursor rule, the fallback/reduced-motion guarantees, the upgrade note (rebuild and re-lock), and the fact that navigation behaviour is application-owned.
  5. Update the architecture data flow to include `components.css` and the components style injection.
- **Acceptance Criteria:** The e2e spec fails if the navbar styles, spotlight, lift, or hand cursor are missing; the lock/drift proof covers the new artifact; documentation states the hooks and limitations accurately.
- **Verification:** `pnpm e2e` passes and `pnpm validate:all` exits 0.

- **Review Checkpoint (required):** After all planned tasks and their verification checks pass, before final validation.
  - **Scope:** Review the implementation against this plan. Base is the repository HEAD at implementation start; candidate is the working tree after Task 5 verification, including untracked files. Included changes: the components schema and navigation preset, hash input, cursor rule, `components.css` generation, tracker support, dashboard control/state, live preview injection, fixture markup and regenerated artifacts, e2e assertions, and documentation. Exclude `node_modules`, `dist`, `.output`, `.nuxt`, coverage, and Playwright reports. Requirements are this plan's Goal, Scope, and every task's Acceptance Criteria.
  - **Execution:** Once the user authorizes implementation, the execution agent automatically invokes `code-review` once with the specified base, candidate, scope, and requirements, unless the user explicitly excludes review. Keep the review read-only. Do not ask for separate approval or wait for the user to invoke it. Do not run unlisted or repeat reviews.
  - **After review:** Record findings and limitations. Fix verified blockers within scope and rerun targeted regression tests and applicable checks. Do not rerun the review automatically. If review cannot be completed or a blocker cannot be fixed within scope, report it and do not mark the checkpoint as passed.

## Final Validation

Run these after every task and its verification have passed:

1. **Full gate:** `pnpm validate:all` exits 0, including lint, typecheck, unit tests, build, e2e, and pack-test; record counts and the Playwright result.
2. **Navbar visual check:** with the fixture and dashboard running, confirm the bar is translucent over content, the gradient runs left to right in both themes, items lift and spotlight on hover, and the bar remains legible.
3. **Cursor check:** hover a primary and a secondary button and confirm the hand cursor; confirm disabled buttons do not show a hand cursor; confirm links still do.
4. **Accessibility fallback:** emulate `backdrop-filter: none` support or read the `@supports` fallback and confirm the bar still has readable contrast; emulate `prefers-reduced-motion: reduce` and confirm no nav lift or spotlight transition runs.
5. **Component preview and lock:** selecting `Glass gradient` updates the preview immediately; re-locking regenerates `components.css`, the lock receipt lists it, and `sp-design check` passes; `ARTIFACT_DRIFT` still triggers when the file is edited.
6. **Compatibility and upgrade note:** a legacy contract without `components` keeps its hash, generates a `components.css` with only the cursor base rule, and requires a rebuild plus re-lock before `check` passes again — verify the note is documented.
7. **Production safety:** build the fixture and confirm `.output` contains no preview markers.
8. **No regressions:** palettes, theme switch, effects, lock flow, and drift proof still pass, and both Nordveria repositories remain untouched.
