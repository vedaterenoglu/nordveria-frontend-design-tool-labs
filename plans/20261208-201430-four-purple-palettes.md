# Add four purple palettes to the design contract

## Goal

Add four new selectable palette presets — **Violet**, **Royal**, **Plum**, and **Mauve** — alongside the existing three, so a project can pick a purple-led visual identity while keeping every other contract behaviour unchanged.

Adding a palette is foundational: it changes the generated token layer, dark overrides, Nuxt UI colour mapping, the effects tints derived from the palette, dashboard cards, fixture/e2e coverage, and documentation. This plan sequences those ripple effects and proves the result end to end.

## Scope

### In scope

- Four complete `PalettePreset` entries: full primary and neutral 50–950 scales, light and dark surface scales, label, summary, primary family, and neutral family.
- Two new neutral scales (`zinc`, `gray`) in addition to the existing `slate` and `stone`.
- Contrast checks that every new palette's primary and surface pairings meet WCAG AA for text (4.5:1) before it ships.
- Adapter coverage proving the generated CSS, app config, `DESIGN.md`, and effects tints reflect each new palette.
- Dashboard palette cards: seven options, correct swatches, and a layout that wraps without breaking the rail.
- One representative new palette exercised in the Playwright proof (light primary, dark primary, and lock/check still pass).
- Contract reference and e2e documentation updates.

### Out of scope

- Changing existing palette presets or their generated values.
- Migrating existing contracts or rewriting lock hashes. The change is additive: contracts using the three current palettes keep their hashes and artifacts byte for byte.
- New contract schema fields. Palettes remain `choices.palette.id`.
- Adding more than these four palettes, or a palette editor.
- Changing typography, spacing, effects, or shell behaviour.

### Assumptions

- The palette `family`/`neutralFamily` strings must be colour families Nuxt UI 4 and Tailwind understand. Use `violet`, `purple`, `fuchsia` for primary and `zinc`, `gray`, `stone` for neutral; generated `--ui-color-primary-*`/`--ui-color-neutral-*` variables override the theme defaults, so the family name is a semantic base, not the source of the values.
- Surface scales reuse the neutral scale structure already used by `forest-slate` (`#ffffff`/`#f8fafc` light, near-black dark) adjusted to each neutral family.
- Existing generated fixtures stay unchanged because the default fixture palette remains `forest-slate`.
- Contrast is measured with a small test-only helper; no runtime contrast code is added to `core`.

### Palette anchors

Full 11-shade scales are defined from these anchors; the implementation fills each scale explicitly (no runtime interpolation).

| Preset | 400 | 600 | 700 | Primary family | Neutral family |
| --- | --- | --- | --- | --- | --- |
| `violet` | `#A78BFA` | `#7C3AED` | `#6D28D9` | `violet` | `zinc` |
| `royal-purple` | `#C084FC` | `#9333EA` | `#7E22CE` | `purple` | `gray` |
| `plum` | `#D8B4FE` | `#7E22CE` | `#581C87` | `fuchsia` | `stone` |
| `mauve` | `#C7B3D6` | `#7A5C8E` | `#5F436F` | `purple` | `stone` |

### Contract and artifact impact

- `choices.palette.id` gains four accepted values; unknown-id validation already rejects anything else, so no schema change is needed.
- Light and dark CSS variables, `generated.app-config.ts`, `DESIGN.md`, the diagonal gradient, hover tint, and pointer spotlight colours are all derived from the palette and therefore change when one of the new palettes is selected.
- Lock hashes change **only** for contracts that choose a new palette, which is expected.

## Tasks

### Task 1: Define the four palettes with complete scales and contrast guarantees

- **Objective:** Add the four presets so the core catalogue offers seven palettes, each complete and accessible.
- **Files:**
  - `packages/core/src/presets.ts`
  - `packages/core/test/palette.test.ts` (new)
  - `packages/core/test/contrast.ts` (new, test-only helper)
  - `packages/core/test/presets.test.ts`
- **Steps:**
  1. Add `zinc` and `gray` `ShadeScale` constants (11 shades each) next to the existing `slate` and `stone`, using Tailwind's neutral scales; reuse `stone` for Plum and Mauve.
  2. Add `violet`, `royalPurple`, `plum`, and `mauve` primary `ShadeScale` constants with all 11 shades. Use the existing anchors and fill the remaining shades consistently with the family ramp.
  3. Add four `PalettePreset` entries to `palettePresets`: id, label, one-line summary that distinguishes the character, `family`, `neutralFamily`, `primary`, `neutral`, and light/dark surface scales in the same shape as the current presets.
  4. Write the test-only `contrastRatio(foreground, background)` helper using the WCAG relative-luminance formula.
  5. Add `palette.test.ts`:
     - ids are unique and the catalogue contains the three existing presets plus the four new ones;
     - every palette has all 11 primary shades, all 11 neutral shades, and the five surface keys in both modes;
     - white text on `primary['600']` is at least 4.5:1;
     - `primary['400']` on `dark.bg` is at least 4.5:1;
     - `light.text` on `light.bg` and `dark.text` on `dark.bg` are at least 4.5:1.
  6. If any check fails, darken the offending anchor until it passes; record the final ratio in the test failure message or a comment.
- **Acceptance Criteria:** Seven palette presets exist; each new palette is structurally complete, has a distinct id and label, and passes the contrast thresholds; existing presets are unchanged.
- **Verification:** `pnpm --filter @sp-labs/design-core test` passes with the new palette tests, and `pnpm --filter @sp-labs/design-core build` succeeds.

### Task 2: Prove generation for every palette without changing existing fixtures

- **Objective:** Confirm each new palette produces the correct token layer, app config, design document, and effect tints, while default outputs and existing fixture bytes stay identical.
- **Files:**
  - `packages/adapter-nuxt-ui/test/palette.test.ts` (new)
  - `packages/adapter-nuxt-ui/src/effects.ts` (read-only unless a palette-specific defect appears)
  - `packages/adapter-nuxt-ui/test/fixtures.test.ts` (only if a genuine default-output change is intended; otherwise unchanged)
- **Steps:**
  1. For each new palette, build a locked contract that selects it and generate CSS, app config, design doc, and effects CSS.
  2. Assert the CSS contains exactly the palette's 11 primary and 11 neutral values in `:root`, the dark overrides for the primary/neutral shades, and no leftover values from another palette.
  3. Assert `generated.app-config.ts` carries the palette's `family` and `neutralFamily`.
  4. Assert `DESIGN.md` names the selected palette and lists it in the choices table.
  5. Assert the diagonal-gradient and hover-tint CSS use `rgba` values derived from the selected palette, and that two different palettes produce different effect CSS.
  6. Assert the existing fixture artifacts are byte-identical before and after this change (run the existing fixture comparison test unchanged).
- **Acceptance Criteria:** Every new palette is fully and correctly represented in every generated artifact; no existing fixture bytes change; output is deterministic.
- **Verification:** `pnpm --filter @sp-labs/design-adapter-nuxt-ui test` passes, including the unchanged fixture comparison test.

### Task 3: Surface the seven palettes in the dashboard

- **Objective:** Make all seven palettes selectable with accurate previews and a layout that stays usable in the control rail.
- **Files:**
  - `packages/dashboard/src/components/controls/PaletteControl.vue`
  - `packages/dashboard/src/styles.css`
  - `packages/dashboard/test/controls.test.ts`
- **Steps:**
  1. Confirm `PaletteControl` already derives its options from `presets.palette`; keep it data-driven so the four new presets appear without special cases.
  2. Add a test that the Palette group renders seven radio cards with the expected labels and that each card's four swatches equal the preset's `primary['500']`, `primary['700']`, `neutral['200']`, and `neutral['900']`.
  3. Add a test that selecting each new palette updates the contract choice and the summary sentence.
  4. Inspect the card grid at the rail width; if seven cards overflow or crowd, adjust the swatch/card layout (wrapping rows or a compact swatch strip) without changing the one-select gesture or adding text inputs.
  5. Verify every swatch remains visible against both light and dark card backgrounds.
- **Acceptance Criteria:** The dashboard shows seven palette cards with correct swatches, all are selectable, the summary reflects the choice, and the rail layout remains intact.
- **Verification:** `pnpm --filter @sp-labs/design-dashboard test` passes, and `pnpm lint` reports no new warnings.

### Task 4: Prove a new palette end to end, document the catalogue, and include the review checkpoint

- **Objective:** Demonstrate one new palette in the real previewed app, keep the lock/check proof working, and document all four additions.
- **Files:**
  - `e2e/dashboard.spec.ts`
  - `e2e/docs/e2e.md`
  - `docs/contract-reference.md`
  - `docs/quickstart.md`
- **Steps:**
  1. In the Playwright spec, select `Violet` and assert the primary button's computed background is `rgb(124, 58, 237)`; switch the preview to Dark and assert `rgb(167, 139, 250)`. Then continue the existing effects, spacing, lock, and drift assertions.
  2. Keep the lock and `ARTIFACT_DRIFT` checks: re-locking with the new palette must regenerate the artifacts and `sp-design check` must exit 0.
  3. Update the palette table in `docs/contract-reference.md` with the four ids and their family/neutral pairings.
  4. Update `docs/quickstart.md` so the palette choices list is current, and extend `e2e/docs/e2e.md` with the new step.
- **Acceptance Criteria:** The e2e spec fails if a new palette's light or dark primary is not applied; the lock/drift proof still passes; the documentation lists all seven palettes accurately.
- **Verification:** `pnpm e2e` passes and `pnpm validate:all` exits 0.

- **Review Checkpoint (required):** After all planned tasks and their verification checks pass, before final validation.
  - **Scope:** Review the implementation against this plan. Base is the repository HEAD at implementation start; candidate is the working tree after Task 4 verification, including untracked files. Included changes: the four palette presets and new neutral scales, contrast tests, adapter palette coverage, dashboard control and styles, e2e assertions, and documentation. Exclude `node_modules`, `dist`, `.output`, `.nuxt`, coverage, and Playwright reports. Requirements are this plan's Goal, Scope, and every task's Acceptance Criteria.
  - **Execution:** Once the user authorizes implementation, the execution agent automatically invokes `code-review` once with the specified base, candidate, scope, and requirements, unless the user explicitly excludes review. Keep the review read-only. Do not ask for separate approval or wait for the user to invoke it. Do not run unlisted or repeat reviews.
  - **After review:** Record findings and limitations. Fix verified blockers within scope and rerun targeted regression tests and applicable checks. Do not rerun the review automatically. If review cannot be completed or a blocker cannot be fixed within scope, report it and do not mark the checkpoint as passed.

## Final Validation

Run these after every task and its verification have passed:

1. **Full gate:** `pnpm validate:all` exits 0, including lint, typecheck, unit tests, build, e2e, and pack-test; record the test counts and Playwright result.
2. **Seven-palette sweep:** select each of the seven palettes in the dashboard and confirm the preview's primary button, page background, and dark mode update; confirm no console errors.
3. **Contrast report:** run the palette contrast test and record the minimum ratio for white-on-600, 400-on-dark, and body text on surfaces; all must meet 4.5:1.
4. **Effects interaction:** with each new palette, switch the surface to `diagonal-bold` and confirm the gradient tint follows the palette rather than staying green or blue.
5. **Compatibility:** a contract using `forest-slate` still validates, keeps its previous lock hash, and passes `sp-design check`; the committed fixture artifacts are unchanged.
6. **Production safety:** build the fixture and confirm `.output` contains no preview markers.
7. **No regressions:** the theme switch, effects, lock flow, and `check` drift proof still pass, and both Nordveria repositories remain untouched.
