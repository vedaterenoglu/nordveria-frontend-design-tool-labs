<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import type { Editor } from '../../state/contract'

const props = defineProps<{ editor: Editor }>()

const options = computed(() =>
  presets.navigation.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary
  }))
)

const selected = computed(() => props.editor.component('navigation').id)

function update(value: string): void {
  props.editor.chooseComponent('navigation', value)
}
</script>

<template>
  <RadioCards
    legend="Navigation"
    name="navigation"
    :options="options"
    :model-value="selected"
    @update:model-value="update"
  >
    <template #preview="{ option }">
      <span class="nav-swatch" :class="`nav-${option.id}`" aria-hidden="true" />
    </template>
  </RadioCards>
</template>
