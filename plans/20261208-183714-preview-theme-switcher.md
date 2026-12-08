# Preview theme switcher at the right edge of the preview toolbar

## Goal

Let the person choosing a design see the live preview in **light, dark, or system mode on demand**, without changing their operating system or using DevTools.

A visible three-state switch at the far right of the preview toolbar drives the real application in the iframe, stays effective while any control changes, and makes the current mode obvious. This closes the remaining gap between "dark tokens exist" and "the human can judge the dark design".

## Scope

### In scope

- An optional `theme` field on the existing `sp-design:apply` preview message.
- The dev-only Nuxt bridge applying that theme inside the previewed application.
- A segmented `System | Light | Dark` control as the **last** element of the preview toolbar, after the Desktop/Tablet/Mobile group and Retry, flush to the right edge.
- The chosen theme is re-sent with every apply, so palette, typography, spacing, density, corner, motion, and shell changes keep the same mode.
- Tests at the protocol, bridge-handler, dashboard-payload, and end-to-end levels, plus documentation updates.

### Out of scope

- A dark theme for the dashboard chrome itself. Only the previewed application changes.
- Persisting the choice across dashboard reloads. The switch starts at `System` each time.
- Changing the generated contract, presets, or `generated.css`; the dark tokens already exist.
- Supporting frameworks other than the Nuxt UI preview module.

### Assumptions

- The switch is three-state: `System` (default), `Light`, `Dark`. `System` resolves through `window.matchMedia('(prefers-color-scheme: dark)')` at apply time and while active.
- Nuxt UI toggles dark mode with the `.dark` class on `<html>`, which is what the generated `.dark { … }` block targets.
- Keeping the message version at `v: 1` is correct: `theme` is optional, so older senders and receivers remain compatible.
- The toolbar order becomes: status · spacer · viewport group · Retry · theme switch, with the theme switch as the rightmost child.

### Protocol change

`ApplyMessage` gains `theme?: 'system' | 'light' | 'dark'`. A message without it keeps today's behaviour (apply tokens only, leave the theme untouched).

### UI change

The preview bar renders a `role="group"` labelled "Preview theme" containing three buttons (`System`, `Light`, `Dark`) with `aria-pressed`. It is the last child of `.preview-bar`; the existing `margin-left: auto` on the viewport group keeps the cluster right-aligned.

## Tasks

### Task 1: Extend the preview protocol with an optional theme

- **Objective:** Let the dashboard tell the bridge which theme to apply, without breaking existing messages.
- **Files:**
  - `packages/core/src/protocol.ts`
  - `packages/core/test/protocol.test.ts`
- **Steps:**
  1. Export `export type PreviewTheme = 'system' | 'light' | 'dark'` and add `theme?: PreviewTheme` to `ApplyMessage`.
  2. In `parseMessage`, accept an absent `theme` and each of the three values; reject any other value or wrong type instead of silently dropping it.
  3. Copy the parsed field through to the returned object so callers see exactly what was validated.
  4. Add tests: an apply message with each theme parses; a message without a theme still parses; `theme: 'blue'`, `theme: 1`, and `theme: null` are rejected.
- **Acceptance Criteria:** The three valid values round-trip; legacy apply messages without `theme` still parse; invalid theme values are rejected rather than ignored.
- **Verification:** `pnpm --filter @sp-labs/design-core test` passes, including the new protocol cases.

### Task 2: Apply the theme inside the dev-only bridge

- **Objective:** Make the previewed application actually switch mode when the dashboard sends a theme.
- **Files:**
  - `packages/nuxt-preview/src/runtime/apply-tokens.ts`
  - `packages/nuxt-preview/src/runtime/plugin.client.ts`
  - `packages/nuxt-preview/test/apply-tokens.test.ts`
- **Steps:**
  1. Add a pure `resolveTheme(theme, matchMedia)` helper: `light` and `dark` return themselves; `system` returns `'dark'` when `matchMedia('(prefers-color-scheme: dark)').matches`, otherwise `'light'`.
  2. Add `applyTheme(root, theme, matchMedia)`: toggle the `.dark` class on the root element, set `root.style.colorScheme` to the resolved mode, and record the last applied theme so a later message can change it.
  3. Extend `createPreviewHandler` options with an optional `applyTheme` callback (default: the helper above). Call it only when the message carries a theme; a message without `theme` must not touch the current mode.
  4. When the applied theme is `system`, register one `matchMedia` change listener that re-applies the resolved theme; remove the previous listener on the next apply and on teardown.
  5. In `plugin.client.ts`, keep the handler construction unchanged (the default callback is enough) and keep the module dev-only.
  6. Tests: each explicit theme sets the class and `color-scheme`; `system` resolves per the mocked `matchMedia`; a message without `theme` leaves the class untouched; switching from dark to light removes `.dark`; a media change while `system` is active flips the class.
- **Acceptance Criteria:** The bridge applies the requested mode to `documentElement`; `system` follows the media query; messages without `theme` change nothing; listeners do not accumulate.
- **Verification:** `pnpm --filter @sp-labs/design-nuxt-preview test` passes with the new cases.

### Task 3: Add the theme switch to the preview toolbar

- **Objective:** Put the control where the human expects it — the far right of the preview bar — and send the theme with every apply.
- **Files:**
  - `packages/dashboard/src/preview/payload.ts` (new)
  - `packages/dashboard/src/components/PreviewFrame.vue`
  - `packages/dashboard/src/styles.css`
  - `packages/dashboard/test/payload.test.ts` (new)
  - `packages/dashboard/test/preview.test.ts`
- **Steps:**
  1. Extract the message builder into `payload.ts`: `buildApplyMessage(editor, theme)` returns the versioned apply message with `contractHash`, `tokens`, `darkTokens`, and `theme`. Keep the existing `toCssVariables` use.
  2. In `PreviewFrame.vue`, hold `const theme = ref<PreviewTheme>('system')`, build every payload through `buildApplyMessage`, and re-apply immediately when the theme changes.
  3. Render the switch after the Retry button, as the last child of `.preview-bar`:
     - `<div class="theme-switch" role="group" aria-label="Preview theme">`
     - three `<button type="button" :aria-pressed="theme === '…'">` for System, Light, Dark.
  4. Style it as a bordered three-segment control matching the viewport control, with the active segment in the ink colour and a visible focus ring; it must not shrink or wrap before the viewport group.
  5. Tests: `buildApplyMessage` includes the theme and the current hash; the toolbar renders the switch as its last child; pressing Dark updates the ref/payload; the toolbar still contains no text input.
- **Acceptance Criteria:** The switch is the rightmost toolbar element, keyboard reachable, shows the active mode, and every apply carries the selected theme; no free-text input is introduced.
- **Verification:** `pnpm --filter @sp-labs/design-dashboard test` passes, and `pnpm lint` accepts the Vue changes.

### Task 4: Prove the switch in the end-to-end test, document it, and review

- **Objective:** Demonstrate that the switch changes the real application's rendered dark mode, not just a class name, and record the behaviour in the docs.
- **Files:**
  - `e2e/dashboard.spec.ts`
  - `e2e/docs/e2e.md`
  - `docs/architecture.md`
  - `docs/quickstart.md`
- **Steps:**
  1. In the Playwright spec, after the preview reports connected, assert the theme group is visible and is the last child of `.preview-bar`.
  2. Click **Dark**; assert `document.documentElement.classList.contains('dark')` is true and the computed background colour of the page body changes from the light value to the dark value (read it with `getComputedStyle`, not inline style).
  3. Click **Light**; assert the class is gone and the computed background returns to the light value.
  4. Change a palette while Dark is active and assert the iframe stays dark, proving the theme survives applies.
  5. Update `e2e/docs/e2e.md` with the new step; add one paragraph to `docs/architecture.md` and one sentence to `docs/quickstart.md` describing the switch and the `theme` field.
- **Acceptance Criteria:** The end-to-end test fails if the iframe ignores the theme; the docs describe the control, its position, and the protocol field accurately.
- **Verification:** `pnpm e2e` reports one passing spec, and `pnpm validate:all` exits 0.

- **Review Checkpoint (required):** After all planned tasks and their verification checks pass, before final validation.
  - **Scope:** Review the implementation against this plan. Base is the repository's first commit; candidate is the working tree after Task 4 verification, including untracked files. Included changes: the protocol field, the bridge theme application, the dashboard payload and toolbar switch, styles, tests, the end-to-end spec, and the documentation updates. Exclude `node_modules`, `dist`, `.output`, `.nuxt`, coverage, and Playwright reports. Requirements are this plan's Goal, Scope, and every task's Acceptance Criteria.
  - **Execution:** Once the user authorizes implementation, the execution agent automatically invokes `code-review` once with the specified base, candidate, scope, and requirements, unless the user explicitly excludes review. Keep the review read-only. Do not ask for separate approval or wait for the user to invoke it. Do not run unlisted or repeat reviews.
  - **After review:** Record findings and limitations. Fix verified blockers within scope and rerun targeted regression tests and applicable checks. Do not rerun the review automatically. If review cannot be completed or a blocker cannot be fixed within scope, report it and do not mark the checkpoint as passed.

## Final Validation

Run these after every task and its verification have passed:

1. **Full gate:** `pnpm validate:all` exits 0, including lint, typecheck, unit tests, build, e2e, and pack-test; record the test counts and the Playwright result.
2. **Human loop:** with `examples/nuxt-fixture` and `sp-design design --preview http://127.0.0.1:4170` running, open the dashboard and confirm the switch sits at the far right of the preview bar, that Dark shows a dark page immediately, that Light restores it, and that changing palette, typography, and spacing keeps the chosen mode.
3. **Protocol compatibility:** send an apply message without `theme` from the browser console of the dashboard and confirm the preview keeps its current mode and only updates tokens.
4. **Production safety:** build the fixture; confirm `.output` contains no `sp-design`/`spDesignPreview`/`data-sp-design-dark` markers and that no theme listener ships.
5. **No regressions:** the generated artifacts and `sp-design check` still pass for `examples/nuxt-fixture`, and both Nordveria repositories remain untouched.
