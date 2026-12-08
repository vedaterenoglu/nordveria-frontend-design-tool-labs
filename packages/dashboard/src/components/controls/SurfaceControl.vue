<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import type { Editor } from '../../state/contract'

const props = defineProps<{ editor: Editor }>()

const options = computed(() =>
  presets.surface.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary
  }))
)

const selected = computed(() => props.editor.effect('surface').id)

function update(value: string): void {
  props.editor.chooseEffect('surface', value)
}
</script>

<template>
  <RadioCards
    legend="Surface"
    name="surface"
    :options="options"
    :model-value="selected"
    @update:model-value="update"
  >
    <template #preview="{ option }">
      <span class="surface-swatch" :class="`surface-${option.id}`" aria-hidden="true" />
    </template>
  </RadioCards>
</template>
