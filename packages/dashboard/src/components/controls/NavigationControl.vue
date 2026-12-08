<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import { useContractStore } from '../../stores/contract'

const editor = useContractStore()

const options = computed(() =>
  presets.navigation.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary
  }))
)

const selected = computed(() => editor.component('navigation').id)

function update(value: string): void {
  editor.chooseComponent('navigation', value)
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
