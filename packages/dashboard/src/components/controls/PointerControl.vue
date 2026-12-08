<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import { useContractStore } from '../../stores/contract'

const editor = useContractStore()

const options = computed(() =>
  presets.pointer.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary
  }))
)

const selected = computed(() => editor.effect('pointer').id)

function update(value: string): void {
  editor.chooseEffect('pointer', value)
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
