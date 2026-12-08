import { reactive } from 'vue'
import type {
  Choice,
  ChoiceCategory,
  Contract,
  Lock,
  PresetCatalog
} from '@sp-labs/design-core'
import { findPreset, hashChoices, stepCount } from '@sp-labs/design-core'

const STEP_CATEGORIES: readonly ChoiceCategory[] = ['spacing', 'radius']

export interface EditorState {
  contract: Contract
  baseline: Record<ChoiceCategory, string>
  dirty: boolean
}

export interface Editor {
  state: EditorState
  choose(category: ChoiceCategory, id: string): void
  setStep(category: ChoiceCategory, step: number): void
  stepOf(category: ChoiceCategory): number
  choice(category: ChoiceCategory): Choice
  presetFor<C extends ChoiceCategory>(category: C): PresetCatalog[C][number] | undefined
  changedCategories(): ChoiceCategory[]
  summary(): string
  serialize(): Contract
  markSaved(): void
  markLocked(lock: Lock): void
  isLocked(): boolean
  hash(): string
}

function snapshot(contract: Contract): Record<ChoiceCategory, string> {
  const copy = JSON.parse(JSON.stringify(contract.choices)) as Record<ChoiceCategory, Choice>
  return {
    palette: JSON.stringify(copy.palette),
    typography: JSON.stringify(copy.typography),
    spacing: JSON.stringify(copy.spacing),
    density: JSON.stringify(copy.density),
    radius: JSON.stringify(copy.radius),
    motion: JSON.stringify(copy.motion),
    shell: JSON.stringify(copy.shell)
  }
}

export function defaultStepFor(category: ChoiceCategory): number {
  return STEP_CATEGORIES.includes(category) ? 1 : 0
}

export function createEditor(initial: Contract): Editor {
  const state = reactive({
    contract: JSON.parse(JSON.stringify(initial)) as Contract,
    baseline: snapshot(initial),
    dirty: false
  }) as EditorState

  function choose(category: ChoiceCategory, id: string): void {
    state.contract.choices[category] = { id }
    state.dirty = true
  }

  function setStep(category: ChoiceCategory, step: number): void {
    const current = state.contract.choices[category]
    const available = stepCount(category, current.id)
    const clamped = Math.max(0, Math.min(step, Math.max(0, available - 1)))
    state.contract.choices[category] = { id: current.id, step: clamped }
    state.dirty = true
  }

  function stepOf(category: ChoiceCategory): number {
    return state.contract.choices[category].step ?? defaultStepFor(category)
  }

  function choice(category: ChoiceCategory): Choice {
    return state.contract.choices[category]
  }

  function presetFor<C extends ChoiceCategory>(
    category: C
  ): PresetCatalog[C][number] | undefined {
    return findPreset(category, state.contract.choices[category].id)
  }

  function changedCategories(): ChoiceCategory[] {
    const current = snapshot(state.contract)
    return (Object.keys(current) as ChoiceCategory[]).filter(
      (category) => current[category] !== state.baseline[category]
    )
  }

  function summary(): string {
    const palette = presetFor('palette')
    const typography = presetFor('typography')
    const spacing = presetFor('spacing')
    const density = presetFor('density')
    const radius = presetFor('radius')
    const motion = presetFor('motion')
    const shell = presetFor('shell')

    const labels = [
      palette === undefined ? 'unknown palette' : `${palette.label} palette`,
      typography === undefined ? 'unknown typography' : `${typography.label} typography`,
      spacing === undefined
        ? 'unknown spacing'
        : `${spacing.label} spacing at scale ${stepOf('spacing')}`,
      density === undefined ? 'unknown density' : `${density.label} density`,
      radius === undefined ? 'unknown corners' : `${radius.label} corners at step ${stepOf('radius')}`,
      motion === undefined ? 'unknown motion' : `${motion.label} motion`,
      shell === undefined ? 'unknown shell' : `${shell.label} shell`
    ]

    return `${labels.slice(0, -1).join(', ')}, and ${labels[labels.length - 1]}.`
  }

  function serialize(): Contract {
    return JSON.parse(JSON.stringify(state.contract)) as Contract
  }

  function markSaved(): void {
    state.dirty = false
  }

  function markLocked(lock: Lock): void {
    state.contract.lock = lock
    state.baseline = snapshot(state.contract)
    state.dirty = false
  }

  function isLocked(): boolean {
    return state.contract.lock !== undefined && state.contract.lock.hash === hashChoices(state.contract.choices)
  }

  function hash(): string {
    return hashChoices(state.contract.choices)
  }

  return {
    state,
    choose,
    setStep,
    stepOf,
    choice,
    presetFor,
    changedCategories,
    summary,
    serialize,
    markSaved,
    markLocked,
    isLocked,
    hash
  }
}
