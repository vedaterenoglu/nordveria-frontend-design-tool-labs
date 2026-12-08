# Enforcement

`sp-design check` is the gate. It exits **0** when the contract, the lock, and the artifacts agree;
**1** when anything has drifted; **2** on usage errors or a missing contract.

## What it checks

1. The contract matches the schema and every preset id and step is valid.
2. The lock hash matches the current choices.
3. Every generated artifact exists and is byte-identical to a fresh generation.
4. Optional scans, when enabled in `checks`:
   - `scanHardcodedColors` flags `#rgb`, `#rrggbb`, and `#rrggbbaa` literals in `checks.include`,
     ignoring the `design/` directory.
   - `scanRawControls` flags raw `<button>` and `<input>` elements, unless the file matches an
     entry in `checks.allow`.

## Issue codes

| Code | Meaning |
| --- | --- |
| `SCHEMA_INVALID` | The contract does not match the schema, or a path is unsafe. |
| `PRESET_UNKNOWN` | A choice references a preset that does not exist. |
| `PRESET_STEP_UNSUPPORTED` | A step was supplied for a category that has none. |
| `PRESET_STEP_OUT_OF_RANGE` | A step is outside the preset's slider range. |
| `CONTRACT_NOT_LOCKED` | `build` or `check` ran before the contract was locked. |
| `LOCK_HASH_MISMATCH` | Choices changed after locking, or the lock was edited. |
| `ARTIFACT_DRIFT` | A generated file is missing or differs from a fresh generation. |
| `HARDCODED_COLOR` | An enabled colour scan found a literal colour. |
| `RAW_CONTROL` | An enabled control scan found a raw `<button>` or `<input>`. |

## Wiring it into a project

```json
{
  "scripts": {
    "validate:design": "sp-design check",
    "validate:all": "pnpm lint && pnpm typecheck && pnpm validate:design && pnpm test"
  }
}
```

The check must run **after** the contract is locked and the artifacts are built. If it runs on an
unlocked draft it exits 1 with `CONTRACT_NOT_LOCKED`, which is intentional: a draft must never pass
a gate.

## CI

Run `sp-design check` in the same job that builds the frontend. Keep the generated artifacts
committed so the build and the check see the same bytes; otherwise a stale artifact fails the gate
on a clean checkout, which is the desired behaviour.

## What it does not do

- It does not judge beauty or visual quality.
- It does not rewrite source files. It reports and exits; fixing is a human or agent decision.
- It does not verify that every page uses the components, only the two opt-in scans above.
