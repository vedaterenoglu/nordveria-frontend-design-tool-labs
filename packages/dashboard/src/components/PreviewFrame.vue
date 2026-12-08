<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { PreviewTheme } from '@sp-labs/design-core'
import { useContractStore } from '../stores/contract'
import { createPreviewSender, type PreviewSender, type PreviewState } from '../preview/bridge'
import { buildApplyMessage } from '../preview/payload'

type Viewport = 'desktop' | 'tablet' | 'mobile'

const props = defineProps<{
  previewUrl: string | null
}>()

const editor = useContractStore()

const THEMES: readonly { id: PreviewTheme; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' }
]

const iframe = ref<HTMLIFrameElement | null>(null)
const state = ref<PreviewState>('waiting')
const viewport = ref<Viewport>('desktop')
const theme = ref<PreviewTheme>('system')
let sender: PreviewSender | null = null

const targetOrigin = computed(() => {
  if (!props.previewUrl) {
    return null
  }
  try {
    return new URL(props.previewUrl).origin
  } catch {
    return null
  }
})

const statusLabel = computed(() => {
  if (state.value === 'connected') return 'Live preview connected'
  if (state.value === 'error') return 'Preview not responding'
  return 'Waiting for the preview bridge'
})

const viewportWidth = computed(() => {
  if (viewport.value === 'tablet') return 768
  if (viewport.value === 'mobile') return 390
  return 0
})

function payload() {
  return buildApplyMessage(editor.contract as never, editor.hash(), theme.value)
}

function applyNow(): void {
  sender?.apply(payload())
}

function onWindowMessage(event: MessageEvent): void {
  sender?.handleMessage(event)
}

onMounted(() => {
  if (!targetOrigin.value || !props.previewUrl) {
    return
  }
  const origin = targetOrigin.value
  sender = createPreviewSender({
    targetOrigin: origin,
    source: () => iframe.value?.contentWindow ?? null,
    post: (message) => {
      iframe.value?.contentWindow?.postMessage(message, origin)
    },
    onStateChange: (next) => {
      state.value = next
      if (next === 'connected') {
        applyNow()
      }
    }
  })
  window.addEventListener('message', onWindowMessage)
  sender.start()
  // Send the current tokens immediately: the bridge may have posted its ready
  // message before this listener existed.
  applyNow()
})

onBeforeUnmount(() => {
  window.removeEventListener('message', onWindowMessage)
  sender?.destroy()
  sender = null
})

watch(
  () => editor.contract,
  () => {
    applyNow()
  },
  { deep: true }
)

watch(theme, () => {
  applyNow()
})

function retry(): void {
  sender?.retry()
}

function onFrameLoad(): void {
  sender?.retry()
}
</script>

<template>
  <section class="preview">
    <header class="preview-bar">
      <span class="status" :class="state">
        <span class="status-dot" aria-hidden="true" />
        {{ statusLabel }}
      </span>
      <div class="viewports" role="group" aria-label="Preview width">
        <button type="button" :class="{ active: viewport === 'desktop' }" :aria-pressed="viewport === 'desktop'" @click="viewport = 'desktop'">Desktop</button>
        <button type="button" :class="{ active: viewport === 'tablet' }" :aria-pressed="viewport === 'tablet'" @click="viewport = 'tablet'">Tablet</button>
        <button type="button" :class="{ active: viewport === 'mobile' }" :aria-pressed="viewport === 'mobile'" @click="viewport = 'mobile'">Mobile</button>
      </div>
      <button type="button" class="retry" :disabled="!previewUrl" @click="retry">Retry</button>
      <div class="theme-switch" role="group" aria-label="Preview theme">
        <button
          v-for="option in THEMES"
          :key="option.id"
          type="button"
          :class="{ active: theme === option.id }"
          :aria-pressed="theme === option.id"
          @click="theme = option.id"
        >
          {{ option.label }}
        </button>
      </div>
    </header>

    <div v-if="previewUrl" class="frame-stage">
      <iframe
        ref="iframe"
        class="frame"
        :class="viewport"
        :style="viewportWidth ? { width: `${viewportWidth}px` } : undefined"
        :src="previewUrl"
        title="Live project preview"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        @load="onFrameLoad"
      />
    </div>

    <div v-else class="frame-empty">
      <h2>No preview URL</h2>
      <p>Start the project's dev server, then run:</p>
      <code>sp-design design --preview http://localhost:4170</code>
      <p class="muted">
        The dashboard shows the real application; without it, only the control choices are stored.
      </p>
    </div>
  </section>
</template>
