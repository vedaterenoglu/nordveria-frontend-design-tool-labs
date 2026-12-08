<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import type { RadioOption } from '../types'
import type { Editor } from '../../state/contract'

interface ShellOption extends RadioOption {
  containerMaxPx: number
  headerHeightPx: number
}

const props = defineProps<{ editor: Editor }>()

const options = computed<ShellOption[]>(() =>
  presets.shell.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary,
    containerMaxPx: preset.containerMaxPx,
    headerHeightPx: preset.headerHeightPx
  }))
)

const selected = computed(() => props.editor.state.contract.choices.shell.id)

function update(value: string): void {
  props.editor.choose('shell', value)
}
</script>

<template>
  <RadioCards
    legend="Shell composition"
    name="shell"
    :options="options"
    :model-value="selected"
    @update:model-value="update"
  >
    <template #preview="{ option }">
      <span class="shell-sample" aria-hidden="true">
        <span class="shell-frame" :style="{ width: `${Math.round(option.containerMaxPx / 18)}px` }">
          <span class="shell-header" :style="{ height: `${Math.max(3, Math.round(option.headerHeightPx / 14))}px` }" />
          <span class="shell-body" />
        </span>
      </span>
    </template>
  </RadioCards>
</template>
