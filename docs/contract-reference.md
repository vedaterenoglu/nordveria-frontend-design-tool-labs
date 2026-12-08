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
    "lockFile": "design/lock.json"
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

## Preset ids

| Category | Ids | Slider steps |
| --- | --- | --- |
| `palette` | `forest-slate`, `harbor-blue`, `studio-amber` | none |
| `typography` | `public-sans`, `editorial-pair`, `grotesk-pair` | none |
| `spacing` | `four-point-airy`, `four-point-comfortable`, `four-point-dense` | 4 |
| `density` | `compact`, `regular`, `relaxed` | none |
| `radius` | `sharp` (3), `soft` (3), `round` (3) | per preset |
| `motion` | `none`, `subtle`, `expressive` | none |
| `shell` | `centered`, `wide`, `sidebar` | none |

Only `spacing` and `radius` accept a `step`. A step on any other category is rejected with
`PRESET_STEP_UNSUPPORTED`; an out-of-range step is rejected with `PRESET_STEP_OUT_OF_RANGE`.

## Lock semantics

- The lock hash covers **choices only**, canonicalized with sorted keys, so two orders of the same
  choices produce the same hash.
- `lockedAt` and `lockedBy` are metadata and are not hashed.
- Changing any choice after locking produces `LOCK_HASH_MISMATCH` until the contract is re-locked.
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

Generation is deterministic: the same locked contract produces identical bytes. Line endings are
normalized to `\n` and files end with a single newline.
