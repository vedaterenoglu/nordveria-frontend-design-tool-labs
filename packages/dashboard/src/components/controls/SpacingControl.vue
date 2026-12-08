<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import { useContractStore } from '../../stores/contract'

const editor = useContractStore()

const options = computed(() =>
  presets.spacing.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary
  }))
)

const selected = computed(() => editor.state.contract.choices.spacing.id)
const preset = computed(() => editor.presetFor('spacing'))
const max = computed(() => Math.max(0, (preset.value?.scales.length ?? 1) - 1))
const step = computed(() => editor.stepOf('spacing'))

function update(value: string): void {
  editor.choose('spacing', value)
}

function onSlide(event: Event): void {
  const target = event.target as HTMLInputElement
  editor.setStep('spacing', Number(target.value))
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
