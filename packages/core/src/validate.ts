import type { Contract } from './schema.js'
import { contractSchema } from './schema.js'
import { COMPONENT_CATEGORIES, EFFECT_CATEGORIES, PRESET_CATEGORIES, findPreset, stepCount } from './presets.js'
import { hashContract } from './hash.js'
import type { DesignIssue } from './errors.js'

export type ValidationResult =
  | { ok: true; contract: Contract }
  | { ok: false; issues: DesignIssue[] }

export function validateContract(input: unknown): ValidationResult {
  const parsed = contractSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        code: 'SCHEMA_INVALID' as const,
        path: issue.path.map(String).join('.'),
        message: issue.message
      }))
    }
  }

  const contract = parsed.data
  const issues: DesignIssue[] = []

  for (const category of PRESET_CATEGORIES) {
    const choice = contract.choices[category]
    const preset = findPreset(category, choice.id)

    if (!preset) {
      issues.push({
        code: 'PRESET_UNKNOWN',
        path: `choices.${category}.id`,
        message: `unknown ${category} preset "${choice.id}"`
      })
      continue
    }

    if (choice.step !== undefined) {
      const available = stepCount(category, choice.id)
      if (available <= 1) {
        issues.push({
          code: 'PRESET_STEP_UNSUPPORTED',
          path: `choices.${category}.step`,
          message: `${category} preset "${choice.id}" has no slider steps`
        })
      } else if (choice.step >= available) {
        issues.push({
          code: 'PRESET_STEP_OUT_OF_RANGE',
          path: `choices.${category}.step`,
          message: `${category} preset "${choice.id}" accepts steps 0-${available - 1}, received ${choice.step}`
        })
      }
    }
  }

  if (contract.effects) {
    for (const category of EFFECT_CATEGORIES) {
      const choice = contract.effects[category]
      const preset = findPreset(category, choice.id)
      if (!preset) {
        issues.push({
          code: 'PRESET_UNKNOWN',
          path: `effects.${category}.id`,
          message: `unknown ${category} preset "${choice.id}"`
        })
        continue
      }
      if (choice.step !== undefined) {
        issues.push({
          code: 'PRESET_STEP_UNSUPPORTED',
          path: `effects.${category}.step`,
          message: `${category} preset "${choice.id}" has no slider steps`
        })
      }
    }
  }

  if (contract.components) {
    for (const category of COMPONENT_CATEGORIES) {
      const choice = contract.components[category]
      const preset = findPreset(category, choice.id)
      if (!preset) {
        issues.push({
          code: 'PRESET_UNKNOWN',
          path: `components.${category}.id`,
          message: `unknown ${category} component "${choice.id}"`
        })
        continue
      }
      if (choice.step !== undefined) {
        issues.push({
          code: 'PRESET_STEP_UNSUPPORTED',
          path: `components.${category}.step`,
          message: `${category} component "${choice.id}" has no slider steps`
        })
      }
    }
  }

  if (contract.lock && contract.lock.hash !== hashContract(contract)) {
    issues.push({
      code: 'LOCK_HASH_MISMATCH',
      path: 'lock.hash',
      message: 'lock hash does not match the current choices'
    })
  }

  return issues.length === 0 ? { ok: true, contract } : { ok: false, issues }
}
