# Contract reference

`design/contract.json` is the single source of truth for a project's interface choices. It is
versioned in the repository and never edited by hand while the dashboard is open.

## Schema (version 1)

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
  "paths": {
    "generatedCss": "design/generated.css",
    "generatedAppConfig": "design/generated.app-config.ts",
    "designDoc": "design/DESIGN.md",
    "lockFile": "design/lock.json",
    "effectsCss": "design/effects.css",
    "effectsJs": "design/effects.js",
    "componentsCss": "design/components.css"
  },
  "components": {
    "navigation": { "id": "none" }
  },
  "effects": {
    "surface": { "id": "flat" },
    "hover": { "id": "none" },
    "pointer": { "id": "none" },
    "entrance": { "id": "none" }
  },
  "checks": {
    "scanHardcodedColors": false,
    "scanRawControls": false,
    "include": ["app/**/*.vue"],
    "allow": []
  },
  "lock": {
    "hash": "sha256:…",
    "lockedAt": "2026-12-08T14:00:00.000Z",
    "lockedBy": "sp-design"
  }
}
```

- Every object is strict: unknown keys are rejected.
- Paths are repository-relative and may not be absolute or contain `..`.
- `lock` is optional. `build` and `check` require it.
- `paths.effectsCss`, `paths.effectsJs`, and `paths.componentsCss` are optional and default to the
  files shown.
- `components` is optional; contracts without it keep their previous hash.

## Preset ids

| Category | Ids | Slider steps |
| --- | --- | --- |
| `palette` | `forest-slate`, `harbor-blue`, `studio-amber`, `violet`, `royal-purple`, `plum`, `mauve`, `classic-navy`, `midnight`, `steel-navy`, `sapphire` | none |
| `typography` | `public-sans`, `editorial-pair`, `grotesk-pair` | none |
| `spacing` | `four-point-airy`, `four-point-comfortable`, `four-point-dense` | 4 |
| `density` | `compact`, `regular`, `relaxed` | none |
| `radius` | `sharp` (3), `soft` (3), `round` (3) | per preset |
| `motion` | `none`, `subtle`, `expressive` | none |
| `shell` | `centered`, `wide`, `sidebar` | none |

### Components (optional)

| Category | Ids | Hooks |
| --- | --- | --- |
| `navigation` | `none`, `glass-gradient` | `[data-sp-nav]` on the header, `[data-sp-nav-item]` on its links |

`glass-gradient` renders a semi-transparent bar with a left-to-right palette gradient and backdrop
blur, a solid fallback when blur is unsupported, hover lift, a pointer spotlight, focus rings, and
reduced-motion guards. The component styles are appearance only; navigation layout and menu
behaviour stay application-owned.

The interaction base rule applies to every contract: enabled buttons, `[role="button"]` elements,
and `[data-sp-hover]` elements use `cursor: pointer`; disabled buttons do not.

### Effects (optional)

| Category | Ids | Meaning |
| --- | --- | --- |
| `surface` | `flat`, `diagonal-soft`, `diagonal-bold` | A smooth diagonal gradient wash from one corner, stronger in dark mode; never lines or stripes. |
| `hover` | `none`, `lift`, `tint` | Response of opted-in elements on a hovering pointer. |
| `pointer` | `none`, `spotlight` | A soft highlight that follows the pointer over opted-in surfaces. |
| `entrance` | `none`, `fade-up`, `reveal` | Element-level entrance motion. |

`effects` is optional. Contracts without it keep their previous hash and generate an inert
`effects.css`; the defaults are `flat`, `none`, `none`, `none`.

### Effect hooks

Pages opt in with four attributes; the generated CSS decides the behaviour, so the same markup works
in every framework:

| Attribute | Opt in |
| --- | --- |
| `data-sp-surface` | The page wrapper or section that should carry the surface treatment. |
| `data-sp-hover` | Buttons, cards, and other interactive surfaces. |
| `data-sp-pointer` | The surface where the pointer spotlight should appear. |
| `data-sp-motion` | Sections that should animate on entrance. |

Only `spacing` and `radius` accept a `step`. A step on any other category is rejected with
`PRESET_STEP_UNSUPPORTED`; an out-of-range step is rejected with `PRESET_STEP_OUT_OF_RANGE`.

Palette families map to the Nuxt UI colour families: `forest-slate` green/slate, `harbor-blue`
blue/slate, `studio-amber` amber/stone, `violet` violet/zinc, `royal-purple` purple/gray,
`plum` fuchsia/stone, `mauve` purple/stone, `classic-navy` blue/slate, `midnight` indigo/slate,
`steel-navy` slate/gray, and `sapphire` blue/gray. The generated CSS overrides every shade, so the
family names only select the semantic base.

## Lock semantics

- The lock hash covers the choices, plus `effects` and/or `components` when those sections exist,
  canonicalized with sorted keys. Contracts with neither keep the historical choices-only hash.
- `lockedAt` and `lockedBy` are metadata and are not hashed.
- Changing any choice or effect after locking produces `LOCK_HASH_MISMATCH` until the contract is
  re-locked.
- Re-locking is a human action through the dashboard review, which requires an explicit
  confirmation when a lock already exists.
- `lock.json` records the contract hash, the generator version, the build time, and the hash of
  every generated artifact. It is a receipt, not an input to the drift comparison.

## Generated artifacts

| File | Purpose |
| --- | --- |
| `generated.css` | `:root` token layer, dark overrides, reduced-motion override, Nuxt UI variables. |
| `generated.app-config.ts` | `ui.colors` fragment to merge into `app.config.ts`. |
| `DESIGN.md` | Human and agent-readable choices, resolved values, rules, and commands. |
| `effects.css` | Surface, hover, pointer, and entrance rules keyed to the four attribute hooks. |
| `effects.js` | Optional dependency-free pointer tracker, emitted for the spotlight or the navigation component. |
| `components.css` | Universal cursor rules plus the selected component styles, keyed to markup hooks. |

Generation is deterministic: the same locked contract produces identical bytes. Line endings are
normalized to `\n` and files end with a single newline.

## Upgrading an existing project

This release adds `design/components.css` and the universal cursor rule. After upgrading the tool,
run `sp-design build` and re-lock through the dashboard so the new artifact and the updated lock
manifest are written; until then `sp-design check` reports `ARTIFACT_DRIFT`.
