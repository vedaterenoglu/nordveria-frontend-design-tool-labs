<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import type { Editor } from '../../state/contract'

const props = defineProps<{ editor: Editor }>()

const options = computed(() =>
  presets.radius.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary
  }))
)

const selected = computed(() => props.editor.state.contract.choices.radius.id)
const preset = computed(() => props.editor.presetFor('radius'))
const max = computed(() => Math.max(0, (preset.value?.variants.length ?? 1) - 1))
const step = computed(() => props.editor.stepOf('radius'))
const radius = computed(() => preset.value?.variants[step.value]?.md ?? '0')

function update(value: string): void {
  props.editor.choose('radius', value)
}

function onSlide(event: Event): void {
  const target = event.target as HTMLInputElement
  props.editor.setStep('radius', Number(target.value))
}
</script>

<template>
  <div class="control-stack">
    <RadioCards
      legend="Corners"
      name="radius"
      :options="options"
      :model-value="selected"
      @update:model-value="update"
    />
    <div class="radius-preview" aria-hidden="true">
      <span class="radius-box" :style="{ borderRadius: radius }" />
      <span class="radius-box soft" :style="{ borderRadius: radius }" />
    </div>
    <label class="slider-row">
      <span class="slider-label">Roundness</span>
      <input
        type="range"
        min="0"
        :max="max"
        step="1"
        :value="step"
        aria-label="Corner rounding"
        @input="onSlide"
      />
      <output class="slider-value">{{ step + 1 }} / {{ max + 1 }}</output>
    </label>
  </div>
</template>
