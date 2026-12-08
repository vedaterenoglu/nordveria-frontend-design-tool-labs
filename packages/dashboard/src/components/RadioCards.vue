<script setup lang="ts" generic="T extends RadioOption">
import type { RadioOption } from './types'

const props = defineProps<{
  legend: string
  name: string
  options: readonly T[]
  modelValue: string
}>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
}>()

function select(value: string): void {
  emit('update:modelValue', value)
}
</script>

<template>
  <fieldset class="control">
    <legend>{{ props.legend }}</legend>
    <div class="options" role="radiogroup" :aria-label="props.legend">
      <label
        v-for="option in props.options"
        :key="option.id"
        class="option"
        :class="{ selected: option.id === props.modelValue }"
      >
        <input
          class="option-input"
          type="radio"
          :name="props.name"
          :value="option.id"
          :checked="option.id === props.modelValue"
          @change="select(option.id)"
        />
        <span class="option-body">
          <slot name="preview" :option="option" />
          <span class="option-copy">
            <span class="option-label">{{ option.label }}</span>
            <span class="option-summary">{{ option.summary }}</span>
          </span>
        </span>
      </label>
    </div>
  </fieldset>
</template>
