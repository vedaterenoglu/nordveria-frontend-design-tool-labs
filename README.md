# Design contract tool

A visual, lockable UI contract for Nuxt UI projects.

A human chooses a project's interface values on a two-panel dashboard — palettes,
typography, spacing rhythm, density, corners, motion, and shell composition —
sees the real application update live, and locks the result. Generated tokens,
a Nuxt UI configuration fragment, and agent-readable rules are then enforced by
`sp-design check` in `validate:all`.

## Status

Step 1 of the implementation plan: monorepo foundation, contract schema,
deterministic generators, and the Nuxt UI adapter. The CLI, dashboard, preview
bridge, fixture app, and release pipeline arrive in later steps.

## Packages

- `@sp-labs/design-core` — contract schema, preset catalogs, canonical hash,
  generators, lock manifest.
- `@sp-labs/design-adapter-nuxt-ui` — Nuxt UI 4 token adapter.

## Requirements

Node.js >= 22 and pnpm >= 10.

```sh
pnpm install
pnpm validate:all
```

## License

MIT
