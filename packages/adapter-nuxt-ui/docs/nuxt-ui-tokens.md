# Verified Nuxt UI token surface

This adapter is written against the CSS custom properties that exist in the
installed `@nuxt/ui` version, not against names remembered from documentation.

## Verified source

| Item | Value |
| --- | --- |
| Package | `@nuxt/ui` |
| Version | `4.11.1` |
| Inspected from | `nordveria-gateway-standalone-frontend/node_modules/@nuxt/ui` |
| Static theme file | `dist/runtime/index.css` |
| Runtime color plugin | `dist/runtime/plugins/colors.js` |
| Project-generated mapping | `nordveria-gateway-standalone-frontend/.nuxt/ui.css` |

## Static variables (`dist/runtime/index.css`, inside `@layer theme`)

`--ui-header-height`, `--ui-radius`, `--ui-container`,
`--ui-text-dimmed`, `--ui-text-muted`, `--ui-text-toned`, `--ui-text`,
`--ui-text-highlighted`, `--ui-text-inverted`,
`--ui-bg`, `--ui-bg-muted`, `--ui-bg-elevated`, `--ui-bg-accented`, `--ui-bg-inverted`,
`--ui-border`, `--ui-border-muted`, `--ui-border-accented`, `--ui-border-inverted`.

## Runtime-generated color variables (`dist/runtime/plugins/colors.js`)

The plugin reads `app.config.ts` `ui.colors` and injects a `:root` rule into a
`<style id="nuxt-ui-colors">` element inside `@layer theme`:

- `--ui-color-<key>-<shade>` for every configured color key (`primary`, `neutral`, …)
  and every shade `50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950`.
- `--ui-primary` (and every non-neutral key) as `var(--ui-color-<key>-500)` in light
  mode and `var(--ui-color-<key>-400)` in dark mode.

Because those rules live in `@layer theme`, an unlayered `:root` rule overrides
them, and an inline custom property on `documentElement` overrides both. That is
why this adapter can emit fixed shade values and why the preview bridge can apply
them live.

## Project-level mapping (`nordveria-gateway-standalone-frontend/.nuxt/ui.css`)

The project's Tailwind `@theme` maps `--color-primary-<shade>` and
`--color-neutral-<shade>` onto the `--ui-color-*` variables above, so overriding
the `--ui-color-*` layer changes the rendered utilities.

## Variables this adapter emits

Nuxt UI variables: `--ui-color-primary-<shade>`, `--ui-color-neutral-<shade>`,
`--ui-primary`, `--ui-bg`, `--ui-bg-muted`, `--ui-text`, `--ui-text-muted`,
`--ui-border`, `--ui-border-muted`, `--ui-radius`, `--ui-container`,
`--ui-header-height`.

Tailwind v4 variables: `--font-sans`, `--font-mono` (Tailwind `@theme` variables,
not Nuxt UI).

Project tokens: `--sp-*` variables (font stacks, type scale, spacing,
control heights, radius, motion).

## Not covered in v1

- Semantic color keys (`success`, `info`, `warning`, `error`) keep Nuxt UI defaults.
- Component-level `ui` variant overrides beyond `ui.colors` are not generated.
