# Quickstart

## Requirements

- Node.js >= 22
- A Nuxt 4 project with `@nuxt/ui` 4 (the first supported adapter)
- Google Chrome or Edge if you want the live preview bridge

## 1. Install the CLI

```sh
pnpm add -D @sp-labs/design-cli @sp-labs/design-nuxt-preview
```

The preview module is optional; the token generator works without it.

## 2. Create the contract

```sh
pnpm exec sp-design init
```

This writes `design/contract.json` with default choices. Nothing is generated yet, and the contract
is unlocked.

## 3. Choose the design visually

Start your project dev server (for example `pnpm dev` on `http://localhost:4170`), then:

```sh
pnpm exec sp-design design --preview http://localhost:4170
```

The dashboard opens on `http://127.0.0.1:4317`. Every control is a radio, checkbox, or slider —
there is no field to type a colour or a value. The right side is your real application, themed live
through the dev-only preview module.

Draft choices, including the effect choices, are saved automatically through a single-flight queue.
The contract stays unlocked until you review and lock it. If `design/contract.json` was changed on
disk while the dashboard was open, the next change shows a warning and merges your changed sections
with the file instead of overwriting it.
Use the `System / Light / Dark` switch at the right edge of the preview toolbar to judge the design
in either mode; the chosen mode is re-applied with every change.

## 4. Lock and generate

In the dashboard, choose **Review and lock**, confirm the choices, and lock. The CLI then writes:

- `design/generated.css` — the token layer (`--sp-*`) and Nuxt UI variables
- `design/generated.app-config.ts` — the `ui.colors` fragment
- `design/DESIGN.md` — the rules every agent must follow
- `design/effects.css` — surface, hover, pointer, and entrance rules
- `design/components.css` — cursor rules and the selected component styles
- `design/effects.js` — the optional interaction tracker, written for the pointer spotlight or the
  navigation component
- `design/lock.json` — the contract hash and artifact hashes

To do the same from the terminal on an already-decided contract:

```sh
pnpm exec sp-design lock --yes
pnpm exec sp-design build
```

## 5. Use the artifacts

```ts
// app/app.config.ts
import { designContractAppConfig } from '../design/generated.app-config'

export default defineAppConfig({
  ...designContractAppConfig
})
```

```css
/* app/assets/css/main.css */
@import "tailwindcss";
@import "@nuxt/ui";
@import "../../../design/generated.css";
@import "../../../design/effects.css";
@import "../../../design/components.css";
```

If you choose the navigation component, use its hooks; navigation behaviour stays in your app:

```html
<header data-sp-nav>
  <a data-sp-nav-item href="/">Home</a>
  <a data-sp-nav-item href="/work">Work</a>
</header>
```

Opt in to the chosen effects with attributes; the same attributes work in any framework:

```html
<main data-sp-surface>
  <section data-sp-motion>…</section>
  <button data-sp-hover>Primary</button>
  <div data-sp-pointer data-sp-hover>Card</div>
</main>
```

If you choose the pointer spotlight or the navigation component, copy the generated tracker to the
directory your static assets are served from (for Nuxt, `public/effects.js`) and include it once:

```html
<script src="/effects.js" defer></script>
```

Add the preview module to `nuxt.config.ts` for live theming during design work:

```ts
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@sp-labs/design-nuxt-preview'],
  spDesignPreview: { origin: 'http://127.0.0.1:4317' }
})
```

The module registers nothing outside `nuxt dev`.

Upgrading an existing project? This release adds `design/components.css`; run `sp-design build` and
re-lock before relying on `check`, or it will report `ARTIFACT_DRIFT` for the new artifact.

## 6. Keep it enforced

```sh
pnpm exec sp-design check
```

Add that command to `validate:all`. See [enforcement.md](enforcement.md).
