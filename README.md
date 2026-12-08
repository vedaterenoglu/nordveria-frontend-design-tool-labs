# Design contract tool

[![CI](https://github.com/vedaterenoglu/nordveria-frontend-design-tool-labs/actions/workflows/ci.yml/badge.svg)](https://github.com/vedaterenoglu/nordveria-frontend-design-tool-labs/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-informational.svg)](https://nodejs.org/)

Visual, lockable UI contracts for Nuxt UI projects.

Choose a project's palette, typography, spacing, density, corners, motion, shell, effects, and
navigation on a two-panel dashboard, see the real app update live, then lock the choices. The tool
generates deterministic CSS, a Nuxt UI config fragment, effect and component styles, and
agent-readable rules, and `sp-design check` enforces them in `validate:all`.

Every control is a radio, checkbox, or slider — there is no field to type a colour or a value.

## Quick start

```sh
pnpm add -D @sp-labs/design-cli @sp-labs/design-nuxt-preview
pnpm exec sp-design init
pnpm exec sp-design design --preview http://localhost:4170
# review and lock the contract in the dashboard
pnpm exec sp-design build
pnpm exec sp-design check
```

The dashboard binds to `127.0.0.1:4317`; the preview bridge is dev-only.

## Packages

| Package | Role |
| --- | --- |
| `@sp-labs/design-core` | Contract schema, presets, canonical hash, generators, locks, preview protocol. |
| `@sp-labs/design-adapter-nuxt-ui` | Nuxt UI 4 token, config, design-doc, effect, and component generation. |
| `@sp-labs/design-cli` | `sp-design` commands and the loopback dashboard server. |
| `@sp-labs/design-nuxt-preview` | Dev-only Nuxt module for the live preview. |

## Documentation

The full README, installation details, CLI reference, contract format, generated artifacts, hooks,
package layout, development workflow, and contributing guidance live in
**[docs/README.md](docs/README.md)**.

- [Quickstart](docs/quickstart.md)
- [Contract reference](docs/contract-reference.md)
- [Enforcement](docs/enforcement.md)
- [Architecture](docs/architecture.md)
- [End-to-end proof](e2e/docs/e2e.md)

## Development

```sh
pnpm install
pnpm validate:all   # lint, typecheck, test, build, e2e, pack-test
```

`pnpm e2e` needs Google Chrome and starts the fixture app and dashboard itself. Releases are
tag-driven; see the full README and `.github/workflows/release.yml`.

## License

MIT © 2026 ScalePath Labs. See [LICENSE](LICENSE).
