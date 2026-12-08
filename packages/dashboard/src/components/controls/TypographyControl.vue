<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import type { RadioOption } from '../types'
import type { Editor } from '../../state/contract'

interface TypeOption extends RadioOption {
  displayStack: string
  bodyStack: string
}

const props = defineProps<{ editor: Editor }>()

const options = computed<TypeOption[]>(() =>
  presets.typography.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary,
    displayStack: preset.displayStack,
    bodyStack: preset.bodyStack
  }))
)

const selected = computed(() => props.editor.state.contract.choices.typography.id)

function update(value: string): void {
  props.editor.choose('typography', value)
}
</script>

<template>
  <RadioCards
    legend="Typography"
    name="typography"
    :options="options"
    :model-value="selected"
    @update:model-value="update"
  >
    <template #preview="{ option }">
      <span class="type-sample" aria-hidden="true">
        <span class="type-display" :style="{ fontFamily: option.displayStack }">Ag</span>
        <span class="type-body" :style="{ fontFamily: option.bodyStack }">Aa</span>
      </span>
    </template>
  </RadioCards>
</template>
