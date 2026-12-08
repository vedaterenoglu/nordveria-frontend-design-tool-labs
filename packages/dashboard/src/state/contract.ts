import { reactive } from 'vue'
import type {
  Choice,
  ChoiceCategory,
  ComponentCategory,
  Components,
  Contract,
  EffectCategory,
  Effects,
  Lock,
  PresetCatalog
} from '@sp-labs/design-core'
import {
  DEFAULT_COMPONENTS,
  DEFAULT_EFFECTS,
  findPreset,
  hashContract,
  resolveComponents,
  resolveEffects,
  stepCount
} from '@sp-labs/design-core'

const STEP_CATEGORIES: readonly ChoiceCategory[] = ['spacing', 'radius']

export interface EditorBaseline {
  choices: Record<ChoiceCategory, string>
  effects?: Record<EffectCategory, string>
  components?: Record<ComponentCategory, string>
}

export interface EditorState {
  contract: Contract
  baseline: EditorBaseline
  dirty: boolean
}

export interface Editor {
  state: EditorState
  choose(category: ChoiceCategory, id: string): void
  setStep(category: ChoiceCategory, step: number): void
  stepOf(category: ChoiceCategory): number
  choice(category: ChoiceCategory): Choice
  presetFor<C extends ChoiceCategory>(category: C): PresetCatalog[C][number] | undefined
  effect(category: EffectCategory): Choice
  chooseEffect(category: EffectCategory, id: string): void
  effectPresetFor<C extends EffectCategory>(category: C): PresetCatalog[C][number] | undefined
  component(category: ComponentCategory): Choice
  chooseComponent(category: ComponentCategory, id: string): void
  componentPresetFor<C extends ComponentCategory>(category: C): PresetCatalog[C][number] | undefined
  changedCategories(): string[]
  summary(): string
  serialize(): Contract
  markSaved(): void
  markLocked(lock: Lock): void
  isLocked(): boolean
  hash(): string
}

function snapshotChoices(contract: Contract): Record<ChoiceCategory, string> {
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

function snapshotEffects(effects: Effects | undefined): Record<EffectCategory, string> | undefined {
  if (!effects) {
    return undefined
  }
  const copy = JSON.parse(JSON.stringify(effects)) as Effects
  return {
    surface: JSON.stringify(copy.surface),
    hover: JSON.stringify(copy.hover),
    pointer: JSON.stringify(copy.pointer),
    entrance: JSON.stringify(copy.entrance)
  }
}

function snapshotComponents(
  components: Components | undefined
): Record<ComponentCategory, string> | undefined {
  if (!components) {
    return undefined
  }
  const copy = JSON.parse(JSON.stringify(components)) as Components
  return {
    navigation: JSON.stringify(copy.navigation)
  }
}

function snapshot(contract: Contract): EditorBaseline {
  return {
    choices: snapshotChoices(contract),
    effects: snapshotEffects(contract.effects),
    components: snapshotComponents(contract.components)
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

  function effect(category: EffectCategory): Choice {
    return resolveEffects(state.contract)[category]
  }

  function chooseEffect(category: EffectCategory, id: string): void {
    if (!state.contract.effects) {
      state.contract.effects = {
        surface: { ...DEFAULT_EFFECTS.surface },
        hover: { ...DEFAULT_EFFECTS.hover },
        pointer: { ...DEFAULT_EFFECTS.pointer },
        entrance: { ...DEFAULT_EFFECTS.entrance }
      }
    }
    state.contract.effects[category] = { id }
    state.dirty = true
  }

  function effectPresetFor<C extends EffectCategory>(
    category: C
  ): PresetCatalog[C][number] | undefined {
    return findPreset(category, effect(category).id)
  }

  function component(category: ComponentCategory): Choice {
    return resolveComponents(state.contract)[category]
  }

  function chooseComponent(category: ComponentCategory, id: string): void {
    if (!state.contract.components) {
      state.contract.components = {
        navigation: { ...DEFAULT_COMPONENTS.navigation }
      }
    }
    state.contract.components[category] = { id }
    state.dirty = true
  }

  function componentPresetFor<C extends ComponentCategory>(
    category: C
  ): PresetCatalog[C][number] | undefined {
    return findPreset(category, component(category).id)
  }

  function changedCategories(): string[] {
    const changed: string[] = []
    const currentChoices = snapshotChoices(state.contract)
    for (const category of Object.keys(currentChoices) as ChoiceCategory[]) {
      if (currentChoices[category] !== state.baseline.choices[category]) {
        changed.push(category)
      }
    }

    const currentEffects = snapshotEffects(state.contract.effects)
    if (currentEffects) {
      const baselineEffects = state.baseline.effects ?? snapshotEffects(DEFAULT_EFFECTS)
      for (const category of Object.keys(currentEffects) as EffectCategory[]) {
        if (currentEffects[category] !== baselineEffects?.[category]) {
          changed.push(category)
        }
      }
    }

    const currentComponents = snapshotComponents(state.contract.components)
    if (currentComponents) {
      const baselineComponents =
        state.baseline.components ?? snapshotComponents(DEFAULT_COMPONENTS)
      for (const category of Object.keys(currentComponents) as ComponentCategory[]) {
        if (currentComponents[category] !== baselineComponents?.[category]) {
          changed.push(category)
        }
      }
    }
    return changed
  }

  function summary(): string {
    const palette = presetFor('palette')
    const typography = presetFor('typography')
    const spacing = presetFor('spacing')
    const density = presetFor('density')
    const radius = presetFor('radius')
    const motion = presetFor('motion')
    const shell = presetFor('shell')
    const surface = effectPresetFor('surface')
    const hover = effectPresetFor('hover')
    const pointer = effectPresetFor('pointer')
    const entrance = effectPresetFor('entrance')
    const navigation = componentPresetFor('navigation')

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

    const effects = [
      `${surface?.label ?? 'flat'} surface`,
      `${hover?.label ?? 'no'} hover`,
      `${pointer?.label ?? 'no'} pointer`,
      `${entrance?.label ?? 'no'} element motion`
    ]

    const navigationLabel = navigation === undefined ? 'unknown navigation' : navigation.label

    return `${labels.slice(0, -1).join(', ')}, and ${labels[labels.length - 1]}. Effects: ${effects.join(', ')}. Components: ${navigationLabel} navigation.`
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
    return state.contract.lock !== undefined && state.contract.lock.hash === hashContract(state.contract)
  }

  function hash(): string {
    return hashContract(state.contract)
  }

  return {
    state,
    choose,
    setStep,
    stepOf,
    choice,
    presetFor,
    effect,
    chooseEffect,
    effectPresetFor,
    component,
    chooseComponent,
    componentPresetFor,
    changedCategories,
    summary,
    serialize,
    markSaved,
    markLocked,
    isLocked,
    hash
  }
}
