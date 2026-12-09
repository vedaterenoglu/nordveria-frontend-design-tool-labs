# Architecture

## Packages

| Package | Published | Role |
| --- | --- | --- |
| `@sp-labs/design-core` | yes | Contract schema, preset catalogues, canonical hash, deterministic generators, lock verification, preview protocol. Pure: no filesystem or framework code. |
| `@sp-labs/design-adapter-nuxt-ui` | yes | Maps a contract to Nuxt UI 4 CSS variables, an `app.config.ts` fragment, and `DESIGN.md`. |
| `@sp-labs/design-cli` | yes | The `sp-design` binary: `init`, `design`, `lock`, `build`, `check`, plus the loopback dashboard server. Ships the built dashboard. |
| `@sp-labs/design-dashboard` | no (private) | Vite + Vue 3 SPA. Bundled into the CLI at build time. |
| `@sp-labs/design-nuxt-preview` | yes | Dev-only Nuxt module that applies dashboard tokens live. |
| `nuxt-fixture` | no | Example Nuxt 4 + Nuxt UI app used by the Playwright proof. |

`core` never imports a framework. Framework knowledge enters through an adapter and, for live
preview, through the Nuxt module.

## Data flow

```
dashboard (127.0.0.1:4317)
  │  selection change
  ├─► POST /api/contract ─────────────► design/contract.json (draft, unlocked)
  ├─► postMessage(sp-design:apply) ───► Nuxt app iframe (dev only)
  │                                        └─► tokens, theme, effects, and component CSS applied
  └─► POST /api/lock ─────────────────► lock + generate + lock.json
                                          │
CI / validate:all ─► sp-design check ─────┘
```

## Preview protocol

Versioned messages (`v: 1`): `sp-design:hello`, `sp-design:ready`, `sp-design:apply`.

- The dashboard sends `apply` with the contract hash, light tokens, dark tokens, an optional theme
  (`system`, `light`, or `dark`), the generated effects stylesheet, and the generated component
  stylesheet, throttled to one message per animation frame. A message without `theme` leaves the current mode untouched; a message without
  `effectsCss` leaves the injected effects alone.
- The theme switch in the preview toolbar is the rightmost control; `system` follows the
  `prefers-color-scheme` media query, and the bridge re-applies on media changes while it is active.
- The contract store owns the dashboard state and the save queue; the preview module only receives
messages. The module accepts messages **only** from the configured dashboard origin, applies light tokens
  inline, writes dark tokens into one `<style data-sp-design-dark>` block, injects the effects into
  one `<style data-sp-design-effects>` element, injects component styles into one
  `<style data-sp-design-components>` element, removes properties that disappear from the next
  apply, and replies with `ready`.
- A passive pointer tracker updates the spotlight variables for `[data-sp-pointer]` elements and for
  the hovered `[data-sp-nav-item]` inside a `[data-sp-nav]` bar; it is inactive under
  `prefers-reduced-motion: reduce`.
- The dashboard accepts `ready` **only** from the iframe's window and the configured origin.
- The module registers nothing when `nuxt.options.dev` is false, and the production build is
  verified to contain no preview markers.

## Dashboard state and saves

The dashboard keeps its contract state in one Pinia store (`stores/contract.ts`). Controls call store
actions; the preview and lock review derive from the store; no component holds a local copy of the
contract.

Saves are debounced and single-flight. A change made while a save is in flight marks the store dirty
and schedules exactly one follow-up save with the latest snapshot, so a change can never be dropped
in favour of an older whole-contract payload.

The contract API is revisioned: `GET /api/contract` returns an `ETag` (SHA-256 of the file bytes), and
saves send it back as `If-Match`. A stale write is rejected with `412 Precondition Failed`; the store
then fetches the current contract, merges the sections the user changed relative to its baseline,
saves the merged contract with the fresh ETag, and shows a warning banner. Clients that do not send
`If-Match` keep the previous permissive behaviour.

Merge failures are explicit: if the contract was deleted, or the re-fetch itself fails, the store
keeps the local edits and shows an error instead of retrying silently, and the autosave path never
surfaces an unhandled rejection. Edits made while the merged save is in flight are folded into the
merged contract and saved by one follow-up save, so a late control change is not lost.

## Effects stay framework-agnostic

The contract stores four effect choices; the adapter emits plain CSS keyed to stable attributes
(`data-sp-surface`, `data-sp-hover`, `data-sp-pointer`, `data-sp-motion`) plus an optional tiny
script for the pointer spotlight. No framework component, runtime, or dependency is involved, so a
future adapter inherits the same behaviour by generating the same stylesheet. Hover rules are
limited to `@media (hover: hover)`, and all motion is disabled under `prefers-reduced-motion`. The
diagonal surface is a smooth gradient wash, not a repeating pattern.

## Why the dashboard cannot be a simple iframe theme

The dashboard and the project are different origins, so a parent page cannot override CSS variables
inside the iframe. That is why a dev-only module exists: it receives tokens and applies them from
inside the application.

## Why SHA-256 is implemented in `core`

The dashboard bundles `core` for the browser. `node:crypto` would drag a Node builtin into that
bundle and break it. A small dependency-free SHA-256 produces identical hashes (verified against
standard vectors) and keeps the package portable.

## Determinism

- Choices are canonicalized with sorted keys before hashing.
- Generated content contains no timestamps; `lock.json` is the only artifact with a build time and
  it is not part of drift comparison.
- Line endings are normalized.

## Security boundaries

- The server binds `127.0.0.1` only, rejects non-loopback `Host` headers, rejects cross-origin
  `Origin` headers, and caps request bodies at 1 MB.
- The iframe is sandboxed with scripts, same-origin, forms, and popups; it loads only the URL you
  recorded.
- Sources and generated code run locally; nothing is uploaded. The dashboard never accepts typed
  values, so a malicious page cannot smuggle arbitrary CSS through the controls.

## Known limitations

- One adapter ships: Nuxt UI 4. Tailwind-only, Vue, React, and plain CSS adapters are future work.
- Shell composition is the only layout archetype; full page archetypes are not implemented.
- Semantic colour keys (`success`, `info`, `warning`, `error`) keep Nuxt UI defaults.
