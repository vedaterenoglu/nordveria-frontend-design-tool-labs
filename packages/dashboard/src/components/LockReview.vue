<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ChoiceCategory, ComponentCategory, EffectCategory } from '@sp-labs/design-core'
import type { Editor } from '../state/contract'

const props = defineProps<{
  editor: Editor
  open: boolean
}>()

const emit = defineEmits<{
  (event: 'close'): void
  (event: 'lock'): void
}>()

const confirmed = ref(false)

watch(
  () => props.open,
  (open) => {
    if (open) {
      confirmed.value = false
    }
  }
)

const hasLock = computed(() => props.editor.state.contract.lock !== undefined)
const changed = computed(() => props.editor.changedCategories())
const summary = computed(() => props.editor.summary())

const CATEGORY_LABELS: Record<string, string> = {
  palette: 'Palette',
  typography: 'Typography',
  spacing: 'Spacing',
  density: 'Density',
  radius: 'Corners',
  motion: 'Motion',
  shell: 'Shell',
  surface: 'Surface',
  hover: 'Hover',
  pointer: 'Pointer',
  entrance: 'Element motion',
  navigation: 'Navigation'
}

const EFFECT_CATEGORIES: readonly EffectCategory[] = ['surface', 'hover', 'pointer', 'entrance']
const COMPONENT_CATEGORIES: readonly ComponentCategory[] = ['navigation']

const rows = computed(() => {
  const base = (Object.keys(CATEGORY_LABELS) as ChoiceCategory[])
    .filter(
      (category) =>
        !EFFECT_CATEGORIES.includes(category as EffectCategory) &&
        !COMPONENT_CATEGORIES.includes(category as ComponentCategory)
    )
    .map((category) => {
      const preset = props.editor.presetFor(category)
      const step = props.editor.choice(category).step
      return {
        category: CATEGORY_LABELS[category] ?? category,
        label: preset?.label ?? 'Unknown',
        detail: step === undefined ? '' : `step ${step + 1}`
      }
    })

  const effects = props.editor.state.contract.effects
    ? EFFECT_CATEGORIES.map((category) => ({
        category: CATEGORY_LABELS[category] ?? category,
        label: props.editor.effectPresetFor(category)?.label ?? 'Unknown',
        detail: 'selected'
      }))
    : []

  const components = props.editor.state.contract.components
    ? COMPONENT_CATEGORIES.map((category) => ({
        category: CATEGORY_LABELS[category] ?? category,
        label: props.editor.componentPresetFor(category)?.label ?? 'Unknown',
        detail: 'selected'
      }))
    : []

  return [...base, ...effects, ...components]
})

const lockValid = computed(() => props.editor.isLocked())
const nothingToLock = computed(() => hasLock.value && lockValid.value && changed.value.length === 0)
const canLock = computed(() => !nothingToLock.value && (!hasLock.value || confirmed.value))

function close(): void {
  emit('close')
}

function lock(): void {
  if (canLock.value) {
    emit('lock')
  }
}
</script>

<template>
  <div v-if="props.open" class="overlay" @click.self="close">
    <div class="review" role="dialog" aria-modal="true" aria-labelledby="review-title">
      <header>
        <h2 id="review-title">Review and lock the contract</h2>
        <button type="button" class="icon" aria-label="Close" @click="close">×</button>
      </header>

      <p class="review-summary">{{ summary }}</p>

      <table class="review-table">
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Choice</th>
            <th scope="col">Detail</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.category">
            <td>{{ row.category }}</td>
            <td>{{ row.label }}</td>
            <td>{{ row.detail }}</td>
          </tr>
        </tbody>
      </table>

      <div v-if="hasLock && changed.length > 0" class="changed">
        <p>Changed since this dashboard loaded the locked contract:</p>
        <ul>
          <li v-for="category in changed" :key="category">{{ CATEGORY_LABELS[category] }}</li>
        </ul>
      </div>

      <label v-if="hasLock" class="confirm">
        <input v-model="confirmed" type="checkbox" />
        <span>I understand this change affects every future UI contribution in this project.</span>
      </label>

      <footer>
        <button type="button" class="ghost" @click="close">Cancel</button>
        <button type="button" class="primary" :disabled="!canLock" @click="lock">
          {{ hasLock ? 'Re-lock contract' : 'Lock contract' }}
        </button>
      </footer>
    </div>
  </div>
</template>
