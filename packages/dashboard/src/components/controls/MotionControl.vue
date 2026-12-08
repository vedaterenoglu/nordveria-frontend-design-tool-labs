<script setup lang="ts">
import { computed } from 'vue'
import { presets } from '@sp-labs/design-core'
import RadioCards from '../RadioCards.vue'
import type { RadioOption } from '../types'
import type { Editor } from '../../state/contract'

interface MotionOption extends RadioOption {
  fastMs: number
}

const props = defineProps<{ editor: Editor }>()

const options = computed<MotionOption[]>(() =>
  presets.motion.map((preset) => ({
    id: preset.id,
    label: preset.label,
    summary: preset.summary,
    fastMs: preset.fastMs
  }))
)

const selected = computed(() => props.editor.state.contract.choices.motion.id)

function update(value: string): void {
  props.editor.choose('motion', value)
}
</script>

<template>
  <RadioCards
    legend="Motion"
    name="motion"
    :options="options"
    :model-value="selected"
    @update:model-value="update"
  >
    <template #preview="{ option }">
      <span class="motion-sample" aria-hidden="true">
        <span class="motion-track">
          <span class="motion-dot" :style="{ transitionDuration: `${option.fastMs}ms` }" />
        </span>
        <span class="motion-value">{{ option.fastMs }}ms</span>
      </span>
    </template>
  </RadioCards>
</template>
