# End-to-end proof

The Playwright test starts the fixture Nuxt app on `127.0.0.1:4170` and the design dashboard on
`127.0.0.1:4317`, then proves the live loop:

1. The dashboard connects to the real app through the dev-only preview bridge.
2. Selecting a palette changes the computed background colour of a rendered primary button.
3. Moving the spacing slider changes the computed row gap of a rendered section.
4. The theme switch at the right edge drives the real app: Dark changes the computed body
   background and survives a palette change; Light restores the light background.
5. The effects choices reach the app: the diagonal surface changes the wrapper's computed
   background, hover lifts the primary button, the section animates with `sp-fade-up`, and the
   spotlight updates `--sp-pointer-x` on the card.
6. Selecting the `violet` palette updates the computed light primary to `#7C3AED` and the dark
   primary to `#A78BFA`; selecting `classic-navy` then updates them to `#1E3A8A` and `#93C5FD`, and
   the lock flow regenerates the artifacts with the final palette.
7. The navigation component renders: the bar's computed background is a left-to-right gradient with
   a backdrop blur, items lift on hover, the pointer spotlight updates, and buttons report a hand
   cursor.
8. Changing typography and then the palette, waiting for autosave, and reloading the dashboard keeps
   both choices. An external edit to `design/contract.json` followed by another choice shows the
   merge warning and preserves both the external change and the local choice.
9. Re-locking through the review dialog regenerates the artifacts, including `design/effects.css`
   and `design/components.css`, and `sp-design check` exits 0.
10. Editing a generated file makes `check` exit 1 with `ARTIFACT_DRIFT`; restoring it returns to 0.

The test restores the fixture's committed contract and artifacts afterwards.

## Run

```sh
pnpm e2e
```

Playwright uses the installed Google Chrome (`channel: 'chrome'`) and starts both servers itself;
set `CI=1` to disable reuse of an already running server.

## Notes

- The fixture's generated artifacts are committed so `nuxt dev` and `nuxt build` work on a fresh
  clone. `pnpm e2e` builds the CLI, adapter, dashboard, and preview module first. Its preparation
  step runs `sp-design check`: when the committed artifacts are still valid it keeps the existing
  lock (so `lockedAt` does not churn), and only re-locks and rebuilds when the check fails.
- The production build must contain no preview plugin. Verify with
  `pnpm --dir examples/nuxt-fixture build` and search `.output/` for `sp-design`; the module
  registers nothing when `dev` is false.
