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
        await mergeFromServer()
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

  async function mergeFromServer(): Promise<void> {
    if (merging || !editor.value) {
      return
    }
    merging = true
    try {
      const local = editor.value
      const server = await fetchContract()
      if (!server.contract) {
        return
      }
      const changed = local.changedCategories()
      const merged = JSON.parse(JSON.stringify(server.contract)) as Contract
      for (const category of changed) {
        if (category in local.state.contract.choices) {
          merged.choices[category as keyof typeof merged.choices] = JSON.parse(
            JSON.stringify(local.state.contract.choices[category as keyof typeof local.state.contract.choices])
          )
        } else if (category in (local.state.contract.effects ?? {})) {
          merged.effects ??= JSON.parse(JSON.stringify(local.state.contract.effects))
          if (merged.effects) {
            ;(merged.effects as Record<string, unknown>)[category] = JSON.parse(
              JSON.stringify(
                local.state.contract.effects?.[
                  category as keyof NonNullable<typeof local.state.contract.effects>
                ]
              )
            )
          }
        } else if (category in (local.state.contract.components ?? {})) {
          merged.components ??= JSON.parse(JSON.stringify(local.state.contract.components))
          if (merged.components) {
            ;(merged.components as Record<string, unknown>)[category] = JSON.parse(
              JSON.stringify(
                local.state.contract.components?.[
                  category as keyof NonNullable<typeof local.state.contract.components>
                ]
              )
            )
          }
        }
      }
      const localMeta = JSON.stringify({
        project: local.state.contract.project,
        paths: local.state.contract.paths,
        checks: local.state.contract.checks
      })
      if (localMeta !== metaBaseline) {
        merged.project = local.state.contract.project
        merged.paths = local.state.contract.paths
        merged.checks = local.state.contract.checks
      }
      try {
        const result = await saveContract(merged, server.etag ?? undefined)
        etag.value = result.etag
        hydrate(merged, result.etag)
        conflict.value = 'The contract changed on disk. Your changes were merged and saved.'
        saveError.value = null
        debugLog('merged', result.etag)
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
