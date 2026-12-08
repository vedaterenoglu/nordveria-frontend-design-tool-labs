# Design contract tool

Visual, lockable UI contracts for Nuxt UI projects.

A human chooses a project's interface values on a two-panel dashboard — palette, typography,
spacing rhythm, density, corners, motion, and shell composition — sees the real application update
live, and locks the result. The tool then generates deterministic tokens, a Nuxt UI configuration
fragment, and agent-readable rules, and enforces them with `sp-design check` in `validate:all`.

The dashboard never accepts free text: every control is a radio, checkbox, or slider.

## Status

All five implementation steps are complete: contract core, Nuxt UI adapter, CLI and dashboard,
dev-only preview bridge with an end-to-end Playwright proof, and packaging, docs, and release
automation. See the plan at `plans/20261208-150239-nordveria-design-contract-tool.md`.

## Quick start

```sh
pnpm add -D @sp-labs/design-cli @sp-labs/design-nuxt-preview
pnpm exec sp-design init
pnpm exec sp-design design --preview http://localhost:4170
```

Review, lock, and then:

```sh
pnpm exec sp-design check
```

Full instructions: [docs/quickstart.md](docs/quickstart.md).

## Packages

| Package | Role |
| --- | --- |
| `@sp-labs/design-core` | Contract schema, presets, canonical hash, generators, locks, preview protocol. |
| `@sp-labs/design-adapter-nuxt-ui` | Nuxt UI 4 token, config, and documentation generation. |
| `@sp-labs/design-cli` | `sp-design` commands and the loopback dashboard server. |
| `@sp-labs/design-nuxt-preview` | Dev-only Nuxt module for live preview. |
| `@sp-labs/design-dashboard` | Private Vite + Vue dashboard, bundled into the CLI. |

## Development

```sh
pnpm install
pnpm validate:all      # lint, typecheck, test, build, e2e, pack-test
```

`pnpm e2e` needs Google Chrome and starts the fixture app and dashboard itself.

## Documentation

- [Quickstart](docs/quickstart.md)
- [Contract reference](docs/contract-reference.md)
- [Enforcement](docs/enforcement.md)
- [Architecture](docs/architecture.md)
- [End-to-end proof](e2e/docs/e2e.md)

## Release

```sh
pnpm changeset
pnpm version-packages
git add -A && git commit -m "Release vX.Y.Z"
git tag vX.Y.Z && git push origin main vX.Y.Z
```

The `Release` workflow publishes the four public packages from the tag with
`pnpm -r publish --access public --no-git-checks --provenance`, in dependency order. It requires an
`NPM_TOKEN` repository secret and the job's `id-token: write` permission for provenance.

## License

MIT
