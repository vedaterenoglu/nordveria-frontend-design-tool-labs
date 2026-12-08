<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import type { RadioOption } from '../types'
import type { Editor } from '../../state/contract'

interface DensityOption extends RadioOption {
  controlHeightPx: number
}

const props = defineProps<{ editor: Editor }>()

const options = computed<DensityOption[]>(() =>
  presets.density.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary,
    controlHeightPx: preset.controlHeightPx
  }))
)

const selected = computed(() => props.editor.state.contract.choices.density.id)

function update(value: string): void {
  props.editor.choose('density', value)
}
</script>

<template>
  <RadioCards
    legend="Density"
    name="density"
    :options="options"
    :model-value="selected"
    @update:model-value="update"
  >
    <template #preview="{ option }">
      <span class="density-sample" aria-hidden="true">
        <span class="density-bar" :style="{ height: `${option.controlHeightPx}px` }" />
        <span class="density-bar ghost" :style="{ height: `${option.controlHeightPx}px` }" />
      </span>
    </template>
  </RadioCards>
</template>
