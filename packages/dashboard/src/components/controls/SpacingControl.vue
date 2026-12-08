<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import type { Editor } from '../../state/contract'

const props = defineProps<{ editor: Editor }>()

const options = computed(() =>
  presets.spacing.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary
  }))
)

const selected = computed(() => props.editor.state.contract.choices.spacing.id)
const preset = computed(() => props.editor.presetFor('spacing'))
const max = computed(() => Math.max(0, (preset.value?.scales.length ?? 1) - 1))
const step = computed(() => props.editor.stepOf('spacing'))

function update(value: string): void {
  props.editor.choose('spacing', value)
}

function onSlide(event: Event): void {
  const target = event.target as HTMLInputElement
  props.editor.setStep('spacing', Number(target.value))
}
</script>

<template>
  <div class="control-stack">
    <RadioCards
      legend="Spacing rhythm"
      name="spacing"
      :options="options"
      :model-value="selected"
      @update:model-value="update"
    />
    <label class="slider-row">
      <span class="slider-label">Scale</span>
      <input
        type="range"
        min="0"
        :max="max"
        step="1"
        :value="step"
        aria-label="Spacing scale"
        @input="onSlide"
      />
      <output class="slider-value">{{ step + 1 }} / {{ max + 1 }}</output>
    </label>
  </div>
</template>
