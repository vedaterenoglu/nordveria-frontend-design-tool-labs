import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import type {
  ChoiceCategory,
  ComponentCategory,
  Contract,
  EffectCategory,
  Lock,
  PresetCatalog
} from '@sp-labs/design-core'
import { createEditor, type Editor } from '../state/contract'
import {
  ApiError,
  fetchContract,
  lockContract,
  saveContract,
  type LockResult
} from '../api'

const SAVE_DELAY_MS = 600

export const useContractStore = defineStore('contract', () => {
  const editor = shallowRef<Editor | null>(null)
  const etag = ref<string | null>(null)
  const saving = ref(false)
  const pending = ref(false)
  const saveError = ref<string | null>(null)
  const conflict = ref<string | null>(null)
  const loading = ref(true)
  const missingContract = ref(false)
  const loadError = ref<string | null>(null)
  let saveTimer: ReturnType<typeof setTimeout> | undefined
  let merging = false
  let suppressWatcher = false

  const contract = computed<Contract | null>(() => editor.value?.state.contract ?? null)
  const state = computed(() => ({ contract: contract.value as Contract }))
  const locked = computed(() => editor.value?.isLocked() ?? false)
  const dirty = computed(() => editor.value?.state.dirty ?? false)

  const onChange = (): void => {
    if (editor.value && !suppressWatcher) {
      scheduleSave()
    }
  }

  // Watch only the editable sections: lock changes (markLocked) must never
  // schedule a draft save that would strip the lock on the server.
  watch(() => editor.value?.state.contract.choices, onChange, { deep: true })
  watch(() => editor.value?.state.contract.effects, onChange, { deep: true })
  watch(() => editor.value?.state.contract.components, onChange, { deep: true })

  let metaBaseline = ''

  function debugLog(event: string, value: unknown): void {
    if (typeof window !== 'undefined' && (window as { __SP_DESIGN_DEBUG__?: boolean }).__SP_DESIGN_DEBUG__) {
      console.debug('[sp-design:save]', event, value)
    }
  }

  function hydrate(initial: Contract, initialEtag: string | null = null): void {
    suppressWatcher = true
    metaBaseline = JSON.stringify({
      project: initial.project,
      paths: initial.paths,
      checks: initial.checks
    })
    editor.value = createEditor(initial)
    queueMicrotask(() => {
      suppressWatcher = false
    })
    etag.value = initialEtag
    loading.value = false
  }

  async function load(): Promise<void> {
    loading.value = true
    try {
      const result = await fetchContract()
      if (!result.contract) {
        missingContract.value = true
        editor.value = null
        return
      }
      hydrate(result.contract, result.etag)
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : 'Unexpected error'
    } finally {
      loading.value = false
    }
  }

  function scheduleSave(delay = SAVE_DELAY_MS): void {
    if (saveTimer !== undefined) {
      clearTimeout(saveTimer)
    }
    saveTimer = setTimeout(() => {
      saveTimer = undefined
      void flush()
    }, delay)
  }

  async function flush(): Promise<void> {
    if (!editor.value) {
      return
    }
    if (saving.value) {
      pending.value = true
      return
    }
    saving.value = true
    try {
      const result = await saveContract(editor.value.serialize(), etag.value ?? undefined)
      etag.value = result.etag
      editor.value.markSaved()
      saveError.value = null
      debugLog('saved', etag.value)
    } catch (error) {
      if (error instanceof ApiError && error.status === 412) {
        try {
          await mergeFromServer()
        } catch (mergeError) {
          saveError.value =
            mergeError instanceof Error ? mergeError.message : 'Conflict merge failed'
        }
      } else {
        saveError.value = error instanceof Error ? error.message : 'Save failed'
      }
    } finally {
      saving.value = false
      if (pending.value) {
        pending.value = false
        void flush()
      }
    }
  }

  function cloneContract<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T
  }

  function currentMeta(editor: Editor): string {
    return JSON.stringify({
      project: editor.state.contract.project,
      paths: editor.state.contract.paths,
      checks: editor.state.contract.checks
    })
  }

  function applyLocalCategories(merged: Contract, local: Editor, categories: string[]): void {
    for (const category of categories) {
      if (category in local.state.contract.choices) {
        merged.choices[category as keyof typeof merged.choices] = cloneContract(
          local.state.contract.choices[category as keyof typeof local.state.contract.choices]
        )
        continue
      }
      if (category in (local.state.contract.effects ?? {})) {
        merged.effects ??= cloneContract(local.state.contract.effects)
        if (merged.effects) {
          ;(merged.effects as Record<string, unknown>)[category] = cloneContract(
            local.state.contract.effects?.[
              category as keyof NonNullable<typeof local.state.contract.effects>
            ]
          )
        }
        continue
      }
      if (category in (local.state.contract.components ?? {})) {
        merged.components ??= cloneContract(local.state.contract.components)
        if (merged.components) {
          ;(merged.components as Record<string, unknown>)[category] = cloneContract(
            local.state.contract.components?.[
              category as keyof NonNullable<typeof local.state.contract.components>
            ]
          )
        }
      }
    }
  }

  function applyEditsSince(
    merged: Contract,
    local: Editor,
    snapshotJson: string
  ): boolean {
    const before = JSON.parse(snapshotJson) as Contract
    const live = local.state.contract
    let edited = false

    for (const category of Object.keys(live.choices) as (keyof typeof live.choices)[]) {
      if (JSON.stringify(live.choices[category]) !== JSON.stringify(before.choices[category])) {
        merged.choices[category] = cloneContract(live.choices[category])
        edited = true
      }
    }
    if (live.effects) {
      merged.effects ??= cloneContract(live.effects)
      if (merged.effects) {
        for (const category of Object.keys(live.effects) as (keyof NonNullable<Contract['effects']>)[]) {
          if (
            merged.effects &&
            JSON.stringify(live.effects[category]) !== JSON.stringify(before.effects?.[category])
          ) {
            ;(merged.effects as Record<string, unknown>)[category] = cloneContract(
              live.effects[category]
            )
            edited = true
          }
        }
      }
    }
    if (live.components) {
      merged.components ??= cloneContract(live.components)
      if (merged.components) {
        for (const category of Object.keys(
          live.components
        ) as (keyof NonNullable<Contract['components']>)[]) {
          if (
            merged.components &&
            JSON.stringify(live.components[category]) !==
              JSON.stringify(before.components?.[category])
          ) {
            ;(merged.components as Record<string, unknown>)[category] = cloneContract(
              live.components[category]
            )
            edited = true
          }
        }
      }
    }
    if (JSON.stringify(live.project) !== JSON.stringify(before.project)) {
      merged.project = cloneContract(live.project)
      edited = true
    }
    if (JSON.stringify(live.paths) !== JSON.stringify(before.paths)) {
      merged.paths = cloneContract(live.paths)
      edited = true
    }
    if (JSON.stringify(live.checks) !== JSON.stringify(before.checks)) {
      merged.checks = cloneContract(live.checks)
      edited = true
    }
    return edited
  }

  async function mergeFromServer(): Promise<void> {
    if (merging || !editor.value) {
      return
    }
    merging = true
    try {
      const local = editor.value
      let server: { contract: Contract | null; etag: string | null }
      try {
        server = await fetchContract()
      } catch {
        saveError.value =
          'Could not reload the contract after a conflict; your changes are kept.'
        return
      }
      if (!server.contract) {
        saveError.value =
          'The contract was removed on disk. Your changes are kept in memory; restore or re-create design/contract.json.'
        return
      }

      const changed = local.changedCategories()
      const meta = currentMeta(local)
      const merged = cloneContract(server.contract)
      applyLocalCategories(merged, local, changed)
      if (meta !== metaBaseline) {
        merged.project = cloneContract(local.state.contract.project)
        merged.paths = cloneContract(local.state.contract.paths)
        merged.checks = cloneContract(local.state.contract.checks)
      }

      const snapshotBeforeSave = JSON.stringify(local.state.contract)
      try {
        const result = await saveContract(merged, server.etag ?? undefined)
        // Compare live values against the pre-save snapshot, including a revert
        // to baseline, so any edit made during the merged save is preserved.
        const editedDuringSave = applyEditsSince(merged, local, snapshotBeforeSave)

        etag.value = result.etag
        hydrate(merged, result.etag)
        conflict.value = 'The contract changed on disk. Your changes were merged and saved.'
        saveError.value = null
        debugLog('merged', result.etag)
        if (editedDuringSave) {
          scheduleSave()
        }
      } catch (error) {
        saveError.value = error instanceof Error ? error.message : 'Merged save failed'
      }
    } finally {
      merging = false
    }
  }

  function choose(...args: Parameters<Editor['choose']>): void {
    editor.value?.choose(...args)
  }
  function setStep(...args: Parameters<Editor['setStep']>): void {
    editor.value?.setStep(...args)
  }
  function stepOf(...args: Parameters<Editor['stepOf']>): number {
    return editor.value?.stepOf(...args) ?? 0
  }
  function choice(...args: Parameters<Editor['choice']>) {
    return editor.value?.choice(...args) ?? { id: 'unknown' }
  }
  function presetFor<C extends ChoiceCategory>(
    category: C
  ): PresetCatalog[C][number] | undefined {
    return editor.value?.presetFor(category)
  }
  function effect(...args: Parameters<Editor['effect']>) {
    return editor.value?.effect(...args) ?? { id: 'none' }
  }
  function chooseEffect(...args: Parameters<Editor['chooseEffect']>): void {
    editor.value?.chooseEffect(...args)
  }
  function effectPresetFor<C extends EffectCategory>(
    category: C
  ): PresetCatalog[C][number] | undefined {
    return editor.value?.effectPresetFor(category)
  }
  function component(...args: Parameters<Editor['component']>) {
    return editor.value?.component(...args) ?? { id: 'none' }
  }
  function chooseComponent(...args: Parameters<Editor['chooseComponent']>): void {
    editor.value?.chooseComponent(...args)
  }
  function componentPresetFor<C extends ComponentCategory>(
    category: C
  ): PresetCatalog[C][number] | undefined {
    return editor.value?.componentPresetFor(category)
  }
  function changedCategories(): string[] {
    return editor.value?.changedCategories() ?? []
  }
  function summary(): string {
    return editor.value?.summary() ?? ''
  }
  function serialize(): Contract {
    if (!editor.value) {
      throw new Error('No contract loaded')
    }
    return editor.value.serialize()
  }
  function markSaved(): void {
    editor.value?.markSaved()
  }
  function markLocked(lock: Lock): void {
    editor.value?.markLocked(lock)
  }
  function isLocked(): boolean {
    return editor.value?.isLocked() ?? false
  }
  function hash(): string {
    if (editor.value) {
      return editor.value.hash()
    }
    return ''
  }

  async function settle(): Promise<void> {
    if (saveTimer !== undefined) {
      clearTimeout(saveTimer)
      saveTimer = undefined
    }
    await flush()
    while (saving.value || pending.value) {
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
  }

  async function lock(): Promise<LockResult> {
    await settle()
    if (saveError.value) {
      throw new Error(saveError.value)
    }
    const result = await lockContract()
    const fresh = await fetchContract()
    if (fresh.contract?.lock) {
      markLocked(fresh.contract.lock)
    }
    etag.value = fresh.etag
    conflict.value = null
    return result
  }

  return {
    editor,
    contract,
    state,
    locked,
    dirty,
    etag,
    saving,
    saveError,
    conflict,
    loading,
    missingContract,
    loadError,
    load,
    hydrate,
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
    hash,
    scheduleSave,
    flush,
    settle,
    lock
  }
})
