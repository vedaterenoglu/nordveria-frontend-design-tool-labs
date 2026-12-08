<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import type { Editor } from '../../state/contract'

const props = defineProps<{ editor: Editor }>()

const options = computed(() =>
  presets.pointer.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary
  }))
)

const selected = computed(() => props.editor.effect('pointer').id)

function update(value: string): void {
  props.editor.chooseEffect('pointer', value)
}
</script>

<template>
  <RadioCards
    legend="Pointer"
    name="pointer"
    :options="options"
    :model-value="selected"
    @update:model-value="update"
  >
    <template #preview>
      <span class="pointer-swatch" aria-hidden="true" />
    </template>
  </RadioCards>
</template>
