# Add an effects section to the design contract

## Goal

Extend the locked contract beyond colours and spacing so a project can also choose its **surface treatment, hover behaviour, pointer effect, and element motion**, and have those choices expressed as plain CSS plus opt-in data attributes that any framework can consume.

The design must stay framework-agnostic: the core knows nothing about Nuxt, the adapter emits CSS and an optional dependency-free script, and future adapters inherit the same behaviour without reimplementing it.

## Scope

### In scope

- An optional `effects` object in the contract with four choices: `surface`, `hover`, `pointer`, `entrance` (element-level motion).
- Preset catalogues: 3 surface treatments, 3 hover behaviours, 2 pointer behaviours, 3 entrance behaviours.
- A second generated stylesheet, `design/effects.css`, using stable attribute hooks (`[data-sp-surface]`, `[data-sp-hover]`, `[data-sp-pointer]`, `[data-sp-motion]`). The diagonal surface is a smooth directional gradient wash, never a repeating line pattern.
- An optional generated `design/effects.js` containing only the pointer-spotlight tracker, emitted when `pointer` is `spotlight`.
- Dashboard controls for the four effects, grouped under "Effects", with the same selection-only interaction rules.
- Live preview of effects through the existing protocol: the dashboard sends the generated effects CSS and the bridge injects it in the iframe; the bridge also tracks the pointer for spotlight preview.
- Fixture hooks, end-to-end assertions, and documentation.
- `check` covers the new artifacts through the existing drift comparison.

### Out of scope

- Custom cursors, magnetic elements, particles, or any effect that requires a component runtime or a third-party library.
- Per-element configuration beyond the four global choices; the contract sets the project's behaviour, not each component's.
- Framework-specific adapters for the effects; only plain CSS and one vanilla script are produced.
- Enforcing that every page uses the hooks. `check` verifies the generated artifacts; adoption is a review rule documented in `DESIGN.md`.

### Assumptions

- Existing contracts without `effects` stay valid. Defaults are `surface: flat`, `hover: none`, `pointer: none`, `entrance: none`, and the generated effects stylesheet is inert for them.
- The lock hash must cover effects, but must not change the hash of contracts that have none. The hash input becomes `choices` for legacy contracts and `{ choices, effects }` when effects exist.
- Effects are CSS-first. The pointer spotlight degrades to a centred highlight without JavaScript; the generated script only adds pointer-follow.
- All motion respects `prefers-reduced-motion: reduce`, and all hover rules are wrapped in `@media (hover: hover)`.

### Contract and artifact changes

```json
"effects": {
  "surface": { "id": "flat" },
  "hover": { "id": "none" },
  "pointer": { "id": "none" },
  "entrance": { "id": "none" }
}
```

`paths` gains optional `effectsCss` and `effectsJs`, defaulting to `design/effects.css` and `design/effects.js`.

| Preset | Values |
| --- | --- |
| `surface` | `flat`, `diagonal-soft`, `diagonal-bold` |
| `hover` | `none`, `lift`, `tint` |
| `pointer` | `none`, `spotlight` |
| `entrance` | `none`, `fade-up`, `reveal` |

## Tasks

### Task 1: Add the effects schema, presets, validation, and hash input

- **Objective:** Define the effects choices as first-class, validated contract data without breaking existing contracts.
- **Files:**
  - `packages/core/src/schema.ts`
  - `packages/core/src/presets.ts`
  - `packages/core/src/validate.ts`
  - `packages/core/src/hash.ts`
  - `packages/core/test/schema.test.ts`
  - `packages/core/test/presets.test.ts`
  - `packages/core/test/hash.test.ts`
  - `packages/core/test/effects.test.ts` (new)
- **Steps:**
  1. Add `effectsSchema` as a strict object of four `choiceSchema` entries (`surface`, `hover`, `pointer`, `entrance`) and make `effects` optional on `contractSchema`.
  2. Add optional `effectsCss` and `effectsJs` relative paths to `pathsSchema`, with the defaults applied by a `resolvePaths(contract)` helper.
  3. Add preset catalogues `surface`, `hover`, `pointer`, and `entrance` with the values in the table, labels, and one-line summaries.
  4. Export `Effects`, `EffectCategory`, `DEFAULT_EFFECTS`, and `resolveEffects(contract)` returning the contract's effects merged over the defaults.
  5. Validate each present effect choice against its catalogue, reject unknown ids, and reject `step` on all four categories (none has slider steps).
  6. Replace the choices-only hash with `hashInput(contract)`: canonicalize `choices` when `effects` is absent, otherwise `{ choices, effects }`; use it in `lock` and `validateContract`.
  7. Tests: legacy contract hashes unchanged; adding or changing an effect changes the hash; unknown effect ids and steps are rejected; defaults resolve correctly.
- **Acceptance Criteria:** Existing contracts validate and keep their current hash; contracts with effects validate, hash over the effects, and reject invalid choices.
- **Verification:** `pnpm --filter @sp-labs/design-core test` passes with the new cases and unchanged fixture hashes.

### Task 2: Generate `effects.css` and the optional pointer script

- **Objective:** Produce a deterministic stylesheet for the chosen effects and, only when needed, the small pointer-follow script.
- **Files:**
  - `packages/core/src/generate.ts`
  - `packages/core/src/schema.ts` (paths, from Task 1)
  - `packages/adapter-nuxt-ui/src/effects.ts` (new)
  - `packages/adapter-nuxt-ui/src/index.ts`
  - `packages/adapter-nuxt-ui/src/design-md.ts`
  - `packages/adapter-nuxt-ui/test/effects.test.ts` (new)
  - `packages/adapter-nuxt-ui/test/fixtures/expected/effects.css` (new)
  - `packages/cli/test/cli.test.ts`
- **Steps:**
  1. Extend `Adapter` with optional `generateEffectsCss(contract)` and `generateEffectsJs(contract)`; `generateAll` collects defined outputs and keeps the existing sorting, path safety, duplicate check, and hashing.
  2. Implement `effects.ts` emitting stable attribute selectors, not preset-specific ones: `[data-sp-surface]`, `[data-sp-hover]`, `[data-sp-pointer]`, `[data-sp-motion]`. The chosen preset decides the declarations; pages only opt in with the attribute.
  3. Surface rules: light and `.dark` variants using palette-derived `rgba` values (no `color-mix` requirement). Emit a smooth `linear-gradient` wash (optionally layered with a soft radial falloff at the origin corner), never `repeating-linear-gradient`. A `flat` rule emits no pattern, and a comment header carries the contract hash.
  4. Hover rules: wrap transitions and hover styles in `@media (hover: hover)`; `lift` uses `translateY` and a shadow, `tint` uses the palette accent at low alpha; preserve focus styles by never removing outlines.
  5. Pointer rules: `[data-sp-pointer]` gets a positioned pseudo-element radial highlight driven by `--sp-pointer-x` / `--sp-pointer-y` with a 50% fallback.
  6. Entrance rules: emit `sp-fade-up` and `sp-reveal` keyframes using `--sp-motion-normal` and `--sp-motion-ease`, applied through `[data-sp-motion]`; wrap all motion in `prefers-reduced-motion` guards.
  7. Emit `effects.js` only when `pointer === 'spotlight'`: a dependency-free IIFE that updates the two custom properties on the nearest `[data-sp-pointer]` element with `requestAnimationFrame` throttling and does nothing under reduced motion.
  8. Extend `DESIGN.md` with the chosen effects, the four attribute hooks, the reduced-motion and hover-only guarantees, and whether `effects.js` must be included.
  9. Tests: byte-stable output for each preset combination; dark and light surface rules; reduced-motion and hover media queries; effects.js absent for `none` and present for `spotlight`; snapshot fixture.
- **Acceptance Criteria:** A locked contract produces `design/effects.css` deterministically; `effects.js` exists only for the spotlight; the CLI writes both and `lock.json` records their hashes.
- **Verification:** `pnpm --filter @sp-labs/design-adapter-nuxt-ui test` and `pnpm --filter @sp-labs/design-cli test` pass, including the new artifact in the manifest.

### Task 3: Add the Effects controls to the dashboard

- **Objective:** Let the human choose the four effects visually, with the same no-typing rules as every other control.
- **Files:**
  - `packages/dashboard/src/state/contract.ts`
  - `packages/dashboard/src/components/ControlPanel.vue`
  - `packages/dashboard/src/components/controls/SurfaceControl.vue` (new)
  - `packages/dashboard/src/components/controls/HoverControl.vue` (new)
  - `packages/dashboard/src/components/controls/PointerControl.vue` (new)
  - `packages/dashboard/src/components/controls/EntranceControl.vue` (new)
  - `packages/dashboard/test/controls.test.ts`
  - `packages/dashboard/test/state.test.ts` (new)
- **Steps:**
  1. Extend the editor with `effect(category)`, `chooseEffect(category, id)`, and resolved-effect defaults; include effect changes in `changedCategories()` and in the summary sentence.
  2. Serialize effects only when the contract already has them or when the human changes one, so legacy contracts are not rewritten on load.
  3. Render an "Effects" group after the existing categories: Surface cards with a small diagonal-pattern preview, Hover cards with a lift/tint preview, Pointer cards with a highlight preview, Element motion cards with a motion preview.
  4. Keep the controls selection-only (`radio` groups), add `aria-live` summary text, and do not introduce text inputs.
  5. Tests: all four groups render; selecting each updates the editor and summary; no text inputs; legacy contract remains effects-free until changed.
- **Acceptance Criteria:** The dashboard exposes the four effects as preset cards, updates the contract and summary, and preserves the no-typing rule.
- **Verification:** `pnpm --filter @sp-labs/design-dashboard test` passes, and `pnpm lint` accepts the new SFCs.

### Task 4: Preview effects live through the protocol

- **Objective:** Show the chosen effects in the real previewed page immediately, without locking or rebuilding.
- **Files:**
  - `packages/core/src/protocol.ts`
  - `packages/core/test/protocol.test.ts`
  - `packages/dashboard/src/preview/payload.ts`
  - `packages/dashboard/src/components/PreviewFrame.vue`
  - `packages/dashboard/test/payload.test.ts`
  - `packages/nuxt-preview/src/runtime/apply-tokens.ts`
  - `packages/nuxt-preview/src/runtime/plugin.client.ts`
  - `packages/nuxt-preview/test/apply-tokens.test.ts`
- **Steps:**
  1. Add optional `effectsCss` (string, maximum 65 536 characters) to `ApplyMessage`; reject wrong types and oversized values.
  2. Build the effects CSS in the dashboard through the adapter's generator and include it in every payload, alongside the tokens and theme.
  3. In the bridge, maintain one `<style data-sp-design-effects>` element: create or update it when `effectsCss` arrives, clear it when the field is empty, and remove it on teardown.
  4. Add the pointer tracker to the bridge: on `pointermove`, update `--sp-pointer-x` / `--sp-pointer-y` on the closest `[data-sp-pointer]` element, throttled by `requestAnimationFrame`, and skip when reduced motion is requested.
  5. Tests: protocol accepts a CSS string and rejects oversized or non-string values; the bridge injects, updates, and clears the style element; the pointer handler sets both variables and ignores reduced motion.
- **Acceptance Criteria:** Changing any effect updates the preview immediately; the stylesheet is scoped to one style element; pointer variables update only while the pointer moves over a hooked element.
- **Verification:** `pnpm --filter @sp-labs/design-core test`, `pnpm --filter @sp-labs/design-dashboard test`, and `pnpm --filter @sp-labs/design-nuxt-preview test` pass.

### Task 5: Prove the effects end to end and document them; include the review checkpoint

- **Objective:** Demonstrate the effects in the real application and record how to adopt them.
- **Files:**
  - `examples/nuxt-fixture/app/app.vue`
  - `examples/nuxt-fixture/app/pages/index.vue`
  - `examples/nuxt-fixture/app/assets/css/main.css`
  - `e2e/dashboard.spec.ts`
  - `docs/contract-reference.md`
  - `docs/architecture.md`
  - `docs/quickstart.md`
  - `e2e/docs/e2e.md`
- **Steps:**
  1. Add the hooks to the fixture: a wrapper with `data-sp-surface`, the primary button and card with `data-sp-hover`, the hero section with `data-sp-motion`, and the card with `data-sp-pointer`. Import `design/effects.css` from the fixture's `main.css`.
  2. In the Playwright spec, after the existing theme assertions: choose `diagonal-bold` and assert the wrapper's computed `background-image` contains `linear-gradient` and does **not** contain `repeating-linear-gradient`; choose `lift` and hover the primary button to assert a transform; choose `fade-up` and assert the section's `animation-name`; choose `spotlight` and move the mouse over the card to assert a `--sp-pointer-x` value.
  3. Keep the later lock step: locking must regenerate `design/effects.css`, and `sp-design check` must pass; the drift assertion at the end covers the new artifact.
  4. Update the contract reference with the effects schema, presets, hooks, defaults, and reduced-motion/hover rules; update the architecture data flow; add the adoption snippet to the quickstart; extend the e2e doc.
- **Acceptance Criteria:** The e2e spec fails if an effect is not applied; the generated effects artifacts are covered by the lock and drift check; documentation states the hooks and limitations accurately.
- **Verification:** `pnpm e2e` passes, and `pnpm validate:all` exits 0.

- **Review Checkpoint (required):** After all planned tasks and their verification checks pass, before final validation.
  - **Scope:** Review the implementation against this plan. Base is the repository's HEAD at implementation start; candidate is the working tree after Task 5 verification, including untracked files. Included changes: schema and presets, hash input, adapter effects generation, generation plumbing, dashboard controls and live preview, bridge injection and pointer tracking, fixture hooks, e2e, and documentation. Exclude `node_modules`, `dist`, `.output`, `.nuxt`, coverage, and Playwright reports. Requirements are this plan's Goal, Scope, and every task's Acceptance Criteria.
  - **Execution:** Once the user authorizes implementation, the execution agent automatically invokes `code-review` once with the specified base, candidate, scope, and requirements, unless the user explicitly excludes review. Keep the review read-only. Do not ask for separate approval or wait for the user to invoke it. Do not run unlisted or repeat reviews.
  - **After review:** Record findings and limitations. Fix verified blockers within scope and rerun targeted regression tests and applicable checks. Do not rerun the review automatically. If review cannot be completed or a blocker cannot be fixed within scope, report it and do not mark the checkpoint as passed.

## Final Validation

Run these after every task and its verification have passed:

1. **Full gate:** `pnpm validate:all` exits 0, including lint, typecheck, unit tests, build, e2e, and pack-test; record the counts and the Playwright result.
2. **Legacy compatibility:** a contract without `effects` still validates, keeps its previous hash, generates an inert `effects.css`, and passes `sp-design check`; the repository's committed fixture contract is not migrated by loading it.
3. **Human loop:** with the fixture app and `sp-design design` running, choose each surface, hover, pointer, and entrance preset and confirm the preview changes immediately; confirm `System`/`Light`/`Dark` still works with the diagonal surface in both themes.
4. **Accessibility:** emulate `prefers-reduced-motion: reduce` and confirm no entrance animation runs; use a touch/coarse pointer emulation and confirm no hover-dependent layout shift.
5. **Production safety:** build the fixture; confirm `.output` contains no `sp-design` preview markers, and that the generated effect CSS (and optional script) is the only effect code shipped.
6. **No regressions:** `sp-design check` passes for the fixture, the theme switcher still works, and both Nordveria repositories remain untouched.
