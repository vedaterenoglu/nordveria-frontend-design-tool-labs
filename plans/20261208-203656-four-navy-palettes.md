# Add four navy palettes to the design contract

## Goal

Add four navy-led palette presets — **Classic Navy**, **Midnight**, **Steel Navy**, and **Sapphire** — so the palette catalogue grows from seven to eleven. They give a project a deep, trustworthy blue identity distinct from the existing `harbor-blue`.

As with the purple additions, a palette is foundational: it feeds the generated token layer, dark overrides, Nuxt UI colour families, effects tints, dashboard cards, fixture/e2e coverage, and documentation. This plan keeps the change additive and proves the result end to end.

## Scope

### In scope

- Four complete `PalettePreset` entries with full primary and neutral 50–950 scales, light and dark surface scales, label, summary, primary family, and neutral family.
- Reuse of the existing `slate`, `gray`, and `stone` neutral scales, plus any new neutral scale only if a navy genuinely needs one.
- Contrast checks for every new palette using the existing test-only WCAG helper in `packages/core/test/contrast.ts`.
- Adapter coverage proving generated CSS, app config, `DESIGN.md`, and effect tints reflect each navy palette.
- Dashboard updates from seven to eleven cards, including the existing count/label assertions and rail layout.
- One representative navy palette exercised in the Playwright proof, plus the existing lock and drift proof.
- Contract reference and e2e documentation updates.

### Out of scope

- Changing the seven existing palettes or their generated values.
- Migrating contracts or rewriting lock hashes. Contracts using the current palettes keep their hashes and artifacts byte for byte.
- New schema fields; palettes remain `choices.palette.id`.
- Adding more than these four palettes, a palette editor, or a navy-specific effect.
- Changing typography, spacing, effects, or shell behaviour.

### Assumptions

- `family`/`neutralFamily` must be colour families Nuxt UI 4 and Tailwind understand. Proposed mapping: `classic-navy` blue/slate, `midnight` indigo/slate, `steel-navy` slate/gray, `sapphire` blue/gray. Generated `--ui-color-primary-*`/`--ui-color-neutral-*` variables override the theme shades, so the family name is only a semantic base.
- All new palettes must keep white text on `primary['600']` at 4.5:1 or better, `primary['400']` on `dark.bg` at 4.5:1, and body text on both surfaces at 4.5:1.
- The fixture's default palette stays `forest-slate`, so committed fixture artifacts must not change.

### Palette anchors

Full 11-shade scales are derived from these anchors; each scale must be explicit, monotonic, and distinct (no repeated hex values).

| Preset | 400 | 600 | 700 | Primary family | Neutral family |
| --- | --- | --- | --- | --- | --- |
| `classic-navy` | `#93C5FD` | `#1E3A8A` | `#172554` | `blue` | `slate` |
| `midnight` | `#93A7D9` | `#1E2A55` | `#121A38` | `indigo` | `slate` |
| `steel-navy` | `#9FB3C8` | `#334E68` | `#243B53` | `slate` | `gray` |
| `sapphire` | `#60A5FA` | `#1D4ED8` | `#1E40AF` | `blue` | `gray` |

Suggested surface bases: Classic Navy on slate (`#ffffff`/`#020617`), Midnight on a near-black cool surface (`#0f1219` muted, `#05060b` dark), Steel Navy on slate (`#0b1220` dark), Sapphire on gray (`#030712` dark). Final values must pass the contrast tests.

### Contract and artifact impact

- `choices.palette.id` gains four accepted values; existing schema validation already rejects unknown ids.
- Light/dark CSS variables, `generated.app-config.ts`, `DESIGN.md`, diagonal gradient, hover tint, and pointer spotlight derive from the palette and change only when a navy palette is selected.
- Dashboard palette card count and the exact-label assertion change from seven to eleven.

## Tasks

### Task 1: Define the four navy palettes with complete scales and contrast guarantees

- **Objective:** Add the four presets so the core catalogue offers eleven palettes, each complete and accessible.
- **Files:**
  - `packages/core/src/presets.ts`
  - `packages/core/test/palette.test.ts`
- **Steps:**
  1. Add four primary `ShadeScale` constants (`classicNavy`, `midnight`, `steelNavy`, `sapphire`) with all 11 shades derived from the anchors. Keep each ramp luminance-monotonic and every shade distinct.
  2. Append four `PalettePreset` entries after `mauve`: ids, labels, distinct one-line summaries, families, neutral scales, and light/dark surface scales in the existing shape. Reuse `slate`, `gray`, and `stone` unless a new neutral is justified.
  3. Extend `palette.test.ts`: rename or extend the new-palette list to cover the four purples **and** the four navies; change the catalogue length assertion from 7 to 11; keep the id/uniqueness, scale-completeness, 11-shade, 5-surface-key, and 4.5:1 contrast checks for all eight newer palettes.
  4. If a contrast check fails, darken the anchor or adjust the surface until it passes; do not weaken the threshold.
- **Acceptance Criteria:** Eleven palettes exist; the four navy presets are structurally complete, distinct from each other and from `harbor-blue`, and pass every contrast assertion; existing palettes are unchanged.
- **Verification:** `pnpm --filter @sp-labs/design-core test` passes, including the updated 11-palette and navy contrast cases, and `pnpm --filter @sp-labs/design-core build` succeeds.

### Task 2: Prove generation for every navy palette without changing fixtures

- **Objective:** Confirm each navy palette reaches every generated artifact and effect tint, while the committed fixture stays byte-identical.
- **Files:**
  - `packages/adapter-nuxt-ui/test/palette.test.ts`
  - `packages/adapter-nuxt-ui/src/effects.ts` (read-only unless a palette-specific defect appears)
- **Steps:**
  1. Extend the palette generation test's palette list to include the four navy ids.
  2. For each navy palette, assert all 11 primary and neutral values appear in the generated CSS, the dark overrides contain the dark values, and `generated.app-config.ts` carries the declared families.
  3. Assert `DESIGN.md` names the navy palette in its choices table.
  4. Assert the diagonal surface and hover tint use `rgba` values derived from the navy primary, and that `classic-navy` and `sapphire` produce different effect CSS despite sharing a family.
  5. Run the existing fixture comparison test unchanged; it must still pass.
- **Acceptance Criteria:** All four navy palettes are correctly represented in CSS, app config, DESIGN.md, and effects; fixtures and existing palette outputs are unchanged; output is deterministic.
- **Verification:** `pnpm --filter @sp-labs/design-adapter-nuxt-ui test` passes, including the unchanged fixture comparison.

### Task 3: Show and test eleven palette cards in the dashboard

- **Objective:** Make the eleven palettes selectable with accurate previews and a rail that stays usable.
- **Files:**
  - `packages/dashboard/test/controls.test.ts`
  - `packages/dashboard/src/components/controls/PaletteControl.vue` (only if a layout or preview defect appears)
  - `packages/dashboard/src/styles.css` (only if the eleven cards need layout adjustment)
- **Steps:**
  1. Update the palette test from seven to eleven cards and extend the expected label list with Classic Navy, Midnight, Steel Navy, and Sapphire in order.
  2. Add swatch assertions for `classic-navy` (`#3b82f6`-family 500, 700, neutral 200/900) consistent with the implemented scale, and a selection test that choosing `classic-navy` updates the contract and summary.
  3. Inspect the control rail with eleven cards; if the cards crowd or overflow, adjust spacing or compact the swatch strip without changing the single-select gesture or adding text inputs.
  4. Confirm every swatch remains distinguishable on the card background.
- **Acceptance Criteria:** Eleven palette cards render with correct labels and swatches, all are selectable, the summary reflects the choice, and the rail remains usable.
- **Verification:** `pnpm --filter @sp-labs/design-dashboard test` passes, and `pnpm lint` reports no new warnings.

### Task 4: Prove a navy palette end to end, document the catalogue, and include the review checkpoint

- **Objective:** Demonstrate one navy palette in the real previewed app, keep the lock/check proof working, and document the additions.
- **Files:**
  - `e2e/dashboard.spec.ts`
  - `e2e/docs/e2e.md`
  - `docs/contract-reference.md`
- **Steps:**
  1. In the Playwright spec, after the existing Violet assertions, select `classic-navy` and assert the computed light primary is `rgb(30, 58, 138)`; switch to Dark and assert `rgb(147, 197, 253)`; return to Light.
  2. Keep the existing effects, spacing, lock, and `ARTIFACT_DRIFT` checks; re-locking with the navy palette must regenerate the artifacts and `sp-design check` must exit 0.
  3. Update the palette row in `docs/contract-reference.md` to list all eleven ids, and extend the palette-family paragraph with the four navy pairings.
  4. Extend `e2e/docs/e2e.md` with the navy step.
- **Acceptance Criteria:** The e2e spec fails if the navy light or dark primary is not applied; the lock/drift proof still passes; documentation lists all eleven palettes and their family pairings accurately.
- **Verification:** `pnpm e2e` passes and `pnpm validate:all` exits 0.

- **Review Checkpoint (required):** After all planned tasks and their verification checks pass, before final validation.
  - **Scope:** Review the implementation against this plan. Base is the repository HEAD at implementation start; candidate is the working tree after Task 4 verification, including untracked files. Included changes: the four navy presets, palette and contrast tests, adapter generation tests, dashboard card tests and any layout tweak, e2e assertions, and documentation. Exclude `node_modules`, `dist`, `.output`, `.nuxt`, coverage, and Playwright reports. Requirements are this plan's Goal, Scope, and every task's Acceptance Criteria.
  - **Execution:** Once the user authorizes implementation, the execution agent automatically invokes `code-review` once with the specified base, candidate, scope, and requirements, unless the user explicitly excludes review. Keep the review read-only. Do not ask for separate approval or wait for the user to invoke it. Do not run unlisted or repeat reviews.
  - **After review:** Record findings and limitations. Fix verified blockers within scope and rerun targeted regression tests and applicable checks. Do not rerun the review automatically. If review cannot be completed or a blocker cannot be fixed within scope, report it and do not mark the checkpoint as passed.

## Final Validation

Run these after every task and its verification have passed:

1. **Full gate:** `pnpm validate:all` exits 0, including lint, typecheck, unit tests, build, e2e, and pack-test; record the counts and the Playwright result.
2. **Eleven-palette sweep:** select each of the eleven palettes in the dashboard and confirm the preview's primary button, page background, and dark mode update; check the rail still scrolls and no console errors appear.
3. **Contrast report:** run the palette contrast test and record the minimum ratio for white-on-600, 400-on-dark, and body text on surfaces for the navy palettes; all must meet 4.5:1.
4. **Effects interaction:** with `classic-navy`, `midnight`, and `sapphire`, switch the surface to `diagonal-bold` and confirm the gradient tint follows the palette and that the two blue-family palettes still differ.
5. **Compatibility:** a contract using `forest-slate` still validates, keeps its previous lock hash, and passes `sp-design check`; committed fixture artifacts are unchanged.
6. **Production safety:** build the fixture and confirm `.output` contains no preview markers.
7. **No regressions:** the theme switch, effects, lock flow, and `check` drift proof still pass, and both Nordveria repositories remain untouched.
