<script setup lang="ts">
import { computed } from 'vue'
import { useContractStore } from '../stores/contract'

const editor = useContractStore()
const emit = defineEmits<{ (event: 'review'): void }>()

const hasLock = computed(() => editor.state.contract.lock !== undefined)
const locked = computed(() => editor.isLocked())
const changed = computed(() => editor.changedCategories().length > 0)
const label = computed(() => {
  if (!hasLock.value) return 'Review and lock'
  if (changed.value || !locked.value) return 'Review changes and re-lock'
  return 'Review contract'
})
const status = computed(() => {
  if (!hasLock.value) return 'Draft — not locked'
  if (changed.value || !locked.value) return 'Locked — changes pending'
  return 'Locked'
})
</script>

<template>
  <footer class="lock-bar">
    <div class="lock-status">
      <span class="lock-pill" :class="{ locked: locked && !changed, pending: hasLock && (changed || !locked) }">
        {{ status }}
      </span>
      <code v-if="editor.state.contract.lock" class="hash">
        {{ editor.state.contract.lock.hash.slice(0, 23) }}…
      </code>
    </div>
    <button type="button" class="primary" @click="emit('review')">{{ label }}</button>
  </footer>
</template>
