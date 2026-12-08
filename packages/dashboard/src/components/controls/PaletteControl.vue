<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import type { RadioOption } from '../types'
import type { Editor } from '../../state/contract'

interface PaletteOption extends RadioOption {
  swatches: string[]
}

const props = defineProps<{ editor: Editor }>()

const options = computed<PaletteOption[]>(() =>
  presets.palette.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary,
    swatches: [
      preset.primary['500'],
      preset.primary['700'],
      preset.neutral['200'],
      preset.neutral['900']
    ]
  }))
)

const selected = computed(() => props.editor.state.contract.choices.palette.id)

function update(value: string): void {
  props.editor.choose('palette', value)
}
</script>

<template>
  <RadioCards
    legend="Palette"
    name="palette"
    :options="options"
    :model-value="selected"
    @update:model-value="update"
  >
    <template #preview="{ option }">
      <span class="swatches" aria-hidden="true">
        <span
          v-for="(color, index) in option.swatches"
          :key="index"
          class="swatch"
          :style="{ background: color }"
        />
      </span>
    </template>
  </RadioCards>
</template>
