<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import type { Editor } from '../../state/contract'

const props = defineProps<{ editor: Editor }>()

const options = computed(() =>
  presets.hover.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary
  }))
)

const selected = computed(() => props.editor.effect('hover').id)

function update(value: string): void {
  props.editor.chooseEffect('hover', value)
}
</script>

<template>
  <RadioCards
    legend="Hover"
    name="hover"
    :options="options"
    :model-value="selected"
    @update:model-value="update"
  >
    <template #preview="{ option }">
      <span class="hover-swatch" :class="`hover-${option.id}`" aria-hidden="true">↥</span>
    </template>
  </RadioCards>
</template>
