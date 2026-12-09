# Design contract tool

[![CI](https://github.com/vedaterenoglu/nordveria-frontend-design-tool-labs/actions/workflows/ci.yml/badge.svg)](https://github.com/vedaterenoglu/nordveria-frontend-design-tool-labs/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](../LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-informational.svg)](https://nodejs.org/)

Visual, lockable UI contracts for Nuxt UI projects.

A human chooses a project's interface values on a two-panel dashboard — palette, typography,
spacing, density, corners, motion, shell composition, effects, and the navigation component — sees
the real application update live, and locks the result. The tool then generates deterministic CSS,
a Nuxt UI configuration fragment, component and effect styles, and agent-readable rules, and
enforces them with `sp-design check` in `validate:all`.

The dashboard never accepts free text: every control is a radio, checkbox, or slider.

This is the full project README. The repository landing page is [`../README.md`](../README.md).

## Table of contents

- [Why](#why)
- [Features](#features)
- [Requirements](#requirements)
- [Install](#install)
- [Quick start](#quick-start)
- [CLI reference](#cli-reference)
- [The contract](#the-contract)
- [Generated artifacts](#generated-artifacts)
- [Effects, components, and hooks](#effects-components-and-hooks)
- [Packages](#packages)
- [Repository layout](#repository-layout)
- [Development](#development)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [Release](#release)
- [License](#license)
- [Status and limitations](#status-and-limitations)

## Why

Design decisions usually live in people's heads, screenshots, or one-off CSS, so every page and
every AI agent re-invents them. This tool turns those decisions into a versioned contract: the human
chooses visually, the choices are hashed and locked, and the same locked contract produces identical
artifacts and a check that fails when the UI drifts.

## Features

- **Selection-only dashboard** — palette, typography, spacing rhythm, density, corners, motion,
  shell, effects, and navigation are chosen with radios and sliders; there is no field for a colour
  or a pixel value.
- **Live preview of the real app** — a dev-only Nuxt module receives tokens, theme, effect CSS, and
  component CSS over a versioned `postMessage` protocol. The dashboard chrome stays light while the
  preview switches between `System`, `Light`, and `Dark`.
- **Eleven palettes** — green, blue, amber, four purples, and four navies, each with complete
  primary and neutral scales and light/dark surfaces that pass WCAG AA contrast checks.
- **Effects** — surface wash (including a smooth diagonal gradient), hover lift or tint, pointer
  spotlight, and element entrance motion, all guarded by `prefers-reduced-motion` and
  `@media (hover: hover)`.
- **Navigation component** — a semi-transparent glass bar with a left-to-right palette gradient,
  backdrop blur and fallback, hover lift, pointer spotlight, and focus rings.
- **Locked contract** — choices are canonicalized with sorted keys and hashed with SHA-256. The
  contract's `lock` block records the hash, timestamp, and author; the generated `lock.json` receipt
  records the generator version, build time, and every artifact hash.
- **Deterministic artifacts** — LF-normalized CSS, TypeScript, and Markdown with a single trailing
  newline and no timestamps.
- **Enforcement for humans and agents** — `sp-design check` verifies the schema, lock, artifact
  hashes, and optional scans, and fails CI on drift.
- **Framework-agnostic output** — plain CSS custom properties and data-attribute hooks; the first
  adapter targets Nuxt UI 4, and future adapters generate the same contract shapes.

## Requirements

- **Node.js `>=22`**
- **pnpm `12.4.2`** for repository development
- A **Nuxt 4** project with **`@nuxt/ui` 4.11.1** (the first supported adapter)
- **Google Chrome or Edge** for the live preview bridge; the end-to-end proof requires the installed
  **Google Chrome** (`channel: 'chrome'`)

The dashboard binds to loopback only (`127.0.0.1`) and refuses non-loopback Host and Origin headers.

## Install

```sh
pnpm add -D @sp-labs/design-cli @sp-labs/design-nuxt-preview
```

The preview module is optional; token generation and enforcement work without it.

The packages are published from version tags (see [Release](#release)). When working inside this
repository, use the workspace packages through pnpm instead of installing from a registry.

## Quick start

```sh
# 1. Create an unlocked contract with the default choices
pnpm exec sp-design init

# 2. Start your app, then open the dashboard against it
pnpm exec sp-design design --preview http://localhost:4170

# 3. Review the choices in the dashboard and lock the contract

# 4. Regenerate the artifacts from the locked contract
pnpm exec sp-design build

# 5. Enforce the contract in CI
pnpm exec sp-design check
```

`init` writes `design/contract.json`. Design choices are saved automatically while you work; the
contract stays unlocked until you review and lock it.

## CLI reference

| Command | Purpose | Key options |
| --- | --- | --- |
| `sp-design init` | Create `design/contract.json` with the default choices. | `--dir <path>`, `--force` |
| `sp-design design` | Serve the visual dashboard on `127.0.0.1:4317` and open the browser. | `--dir`, `--port`, `--preview <url>`, `--no-open` |
| `sp-design lock` | Lock the current choices and write the lock receipt. | `--dir`, `--yes`, `--by <name>` |
| `sp-design build` | Generate the artifacts from the locked contract. | `--dir`, `--check` |
| `sp-design check` | Verify the schema, lock, artifact hashes, and optional scans. | `--dir`, `--json` |

Common options: `--dir <path>` (project directory, default: current directory), `--json`
(machine-readable output), `--help`.

Exit codes: `0` success, `1` contract or check failure, `2` usage error.

## The contract

`design/contract.json` is the single source of truth. It is versioned in the repository and never
edited by hand while the dashboard is open. Abridged example:

```json
{
  "schemaVersion": 1,
  "project": { "name": "my-project" },
  "choices": {
    "palette": { "id": "forest-slate" },
    "typography": { "id": "public-sans" },
    "spacing": { "id": "four-point-comfortable", "step": 1 },
    "density": { "id": "regular" },
    "radius": { "id": "soft", "step": 1 },
    "motion": { "id": "subtle" },
    "shell": { "id": "centered" }
  },
  "effects": {
    "surface": { "id": "diagonal-soft" },
    "hover": { "id": "lift" },
    "pointer": { "id": "spotlight" },
    "entrance": { "id": "fade-up" }
  },
  "components": {
    "navigation": { "id": "glass-gradient" }
  },
  "paths": {
    "generatedCss": "design/generated.css",
    "generatedAppConfig": "design/generated.app-config.ts",
    "designDoc": "design/DESIGN.md",
    "lockFile": "design/lock.json"
  },
  "checks": {
    "scanHardcodedColors": true,
    "scanRawControls": true,
    "include": ["app/**/*.vue"],
    "allow": []
  },
  "lock": {
    "hash": "sha256:58be5f04…",
    "lockedAt": "2026-12-08T14:40:47.486Z",
    "lockedBy": "sp-design"
  }
}
```

The lock hash covers the choices, plus `effects` and/or `components` when those sections exist.
Changing any locked value produces `LOCK_HASH_MISMATCH` until the contract is re-locked, either
through the dashboard review or with `sp-design lock --yes`.

The full field list, preset ids, and validation rules are in
[contract-reference.md](contract-reference.md).

## Generated artifacts

| File | Purpose |
| --- | --- |
| `design/generated.css` | `:root` token layer, dark overrides, reduced-motion override, Nuxt UI variables. |
| `design/generated.app-config.ts` | `ui.colors` fragment to merge into `app.config.ts`. |
| `design/effects.css` | Surface, hover, pointer, and entrance rules keyed to the effect hooks. |
| `design/effects.js` | Optional dependency-free pointer tracker, emitted for the spotlight or the navigation component. |
| `design/components.css` | Universal hand cursor for enabled controls plus the selected component styles. |
| `design/DESIGN.md` | Human and agent-readable choices, resolved values, hooks, rules, and commands. |
| `design/lock.json` | Contract hash, generator version, build time, and every artifact hash. |

Generation of the CSS, TypeScript, and Markdown artifacts is deterministic: the same locked contract
produces identical bytes, with line endings normalized to `\n` and a single trailing newline. The
`lock.json` receipt is intentionally rewritten on each build with a fresh build time.

## Effects, components, and hooks

Pages opt in with data attributes; the generated CSS decides the behaviour, so the same markup works
in any framework:

| Hook | Use it on |
| --- | --- |
| `data-sp-surface` | The page wrapper or section that should carry the surface wash. |
| `data-sp-hover` | Buttons, cards, and other interactive surfaces. |
| `data-sp-pointer` | The surface where the pointer spotlight should appear. |
| `data-sp-motion` | Sections that should animate on entrance. |
| `data-sp-nav` | The navigation bar header. |
| `data-sp-nav-item` | Links or buttons inside the navigation bar. |

```html
<header data-sp-nav>
  <a data-sp-nav-item href="/">Home</a>
  <a data-sp-nav-item href="/work">Work</a>
</header>

<main data-sp-surface>
  <section data-sp-motion>…</section>
  <button data-sp-hover>Primary</button>
  <div data-sp-pointer data-sp-hover>Card</div>
</main>
```

Hover rules apply only on devices with a hovering pointer; all motion is disabled under
`prefers-reduced-motion: reduce`; disabled buttons do not use the hand cursor. Navigation layout
and menu behaviour stay application-owned — the contract styles appearance, not routing or toggles.

## Packages

| Package | Role |
| --- | --- |
| `@sp-labs/design-core` | Contract schema, presets, canonical hash, generators, locks, preview protocol. |
| `@sp-labs/design-adapter-nuxt-ui` | Nuxt UI 4 token, config, design-doc, effect, and component generation. |
| `@sp-labs/design-cli` | The `sp-design` commands and the loopback dashboard server. |
| `@sp-labs/design-nuxt-preview` | Dev-only Nuxt module for live preview; registers nothing in production. |
| `@sp-labs/design-dashboard` | Private Vite + Vue dashboard, bundled into the CLI. Not published. |

## Repository layout

```text
.
├── packages/
│   ├── core/            contract schema, presets, hashers, generators
│   ├── adapter-nuxt-ui/ Nuxt UI 4 adapter and fixtures
│   ├── cli/             sp-design commands and dashboard server
│   ├── dashboard/       Vite + Vue dashboard (private)
│   └── nuxt-preview/    dev-only preview bridge
├── examples/
│   └── nuxt-fixture/    real Nuxt app used by the preview and the e2e proof
├── e2e/                 Playwright proof and its documentation
├── docs/                quickstart, contract reference, enforcement, architecture
├── plans/               implementation plans
└── scripts/             the pack-test verification script
```

## Development

```sh
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm e2e            # needs Google Chrome; starts the fixture and dashboard itself
pnpm validate:all   # lint, typecheck, test, build, e2e, pack-test
```

| Script | What it runs |
| --- | --- |
| `pnpm lint` | ESLint over the workspace. |
| `pnpm typecheck` | TypeScript project references. |
| `pnpm test` | Vitest across the packages. |
| `pnpm build` | Package builds and the bundled dashboard. |
| `pnpm e2e` | Playwright proof against the real Nuxt fixture. |
| `pnpm validate:all` | The full CI gate. |
| `pnpm pack-test` | Verifies the published package contents. |
| `pnpm changeset` | Record a release note and version bump. |
| `pnpm version-packages` | Apply changesets. |

## Documentation

| Document | Read it when |
| --- | --- |
| [quickstart.md](quickstart.md) | You want the tool working in a Nuxt UI project in a few commands. |
| [contract-reference.md](contract-reference.md) | You need the exact fields, preset ids, hooks, and lock semantics. |
| [enforcement.md](enforcement.md) | You want CI and `validate:all` to reject UI drift. |
| [architecture.md](architecture.md) | You want to know how the packages, server, and preview protocol fit together. |
| [../e2e/docs/e2e.md](../e2e/docs/e2e.md) | You want to run or extend the end-to-end proof. |

Design decisions and the build history live in [`../plans/`](../plans/).

## Contributing

Issues and pull requests are welcome. Before opening a pull request, run `pnpm validate:all` and
include a changeset (`pnpm changeset`) for any user-facing change. Keep generated artifacts in sync
with their contract by running `sp-design build` and re-locking instead of editing them by hand.

## Release

Releases are tag-driven and automated by `scripts/release.mjs`:

```sh
pnpm changeset      # while implementing a change: choose patch/minor/major
# commit and merge the change with its changeset
pnpm release:dry    # preflight + planned versions + full gate, no changes
pnpm release        # validate, version, commit, tag, push, watch the workflow
pnpm release:verify # check the last tag's npm versions and staging state
```

`pnpm release` refuses a dirty tree, a branch other than `main`, a local `main` that differs from
`origin/main`, an existing tag, or a missing changeset. It runs `pnpm validate:all`, applies
`changeset version`, commits `Release vX.Y.Z` (signed by your Git configuration), creates the
annotated tag, pushes `main` and the tag, then waits for the `Release` workflow and verifies the npm
versions. It never force-pushes.

Publishing stays in GitHub Actions, so npm provenance is produced by GitHub's OIDC identity. The
workflow requires the `NPM_TOKEN` repository secret and `id-token: write`; no token is read from a
local file. If npm stages the new versions for approval, `pnpm release` stops and tells you to
approve them at <https://www.npmjs.com/org/sp-labs> with 2FA, after which `pnpm release:verify`
confirms the live versions.

## License

MIT © 2026 ScalePath Labs. See [../LICENSE](../LICENSE).

## Status and limitations

- The five implementation steps are complete and the full gate is green; see
  [`../plans/20261208-150239-nordveria-design-contract-tool.md`](../plans/20261208-150239-nordveria-design-contract-tool.md).
- The dashboard is loopback-only and selection-only by design.
- The preview bridge is dev-only and registers nothing in production.
- Nuxt UI 4 is the first supported adapter; other frameworks need their own adapter.
- `check` catches known drift patterns and generated artifacts, not every UI mistake; adoption of the
  hooks remains a review rule.
- Navigation behaviour (sticky, mobile menus, active routes) is intentionally out of scope.
