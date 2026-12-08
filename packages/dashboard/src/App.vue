<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { fetchContract, fetchPreviewUrl, lockContract, saveContract, type LockResult } from './api'
import { createEditor, type Editor } from './state/contract'
import ControlPanel from './components/ControlPanel.vue'
import PreviewFrame from './components/PreviewFrame.vue'
import LockBar from './components/LockBar.vue'
import LockReview from './components/LockReview.vue'

const editor = ref<Editor | null>(null)
const previewUrl = ref<string | null>(null)
const loading = ref(true)
const missingContract = ref(false)
const loadError = ref<string | null>(null)
const saveError = ref<string | null>(null)
const saving = ref(false)
const reviewOpen = ref(false)
const banner = ref<string | null>(null)
const lockResult = ref<LockResult | null>(null)

let saveTimer: ReturnType<typeof setTimeout> | undefined

const locked = computed(() => editor.value?.isLocked() ?? false)
const statusLabel = computed(() => {
  if (!editor.value) return ''
  if (locked.value) return 'Locked'
  return 'Draft'
})

function describe(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected error'
}

function scheduleSave(): void {
  if (saveTimer !== undefined) {
    clearTimeout(saveTimer)
  }
  saveTimer = setTimeout(() => {
    void persist()
  }, 600)
}

async function persist(): Promise<void> {
  const current = editor.value
  if (!current) {
    return
  }
  saving.value = true
  try {
    await saveContract(current.serialize())
    current.markSaved()
    saveError.value = null
  } catch (error) {
    saveError.value = describe(error)
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  try {
    const [contract, url] = await Promise.all([
      fetchContract(),
      fetchPreviewUrl().catch(() => null)
    ])
    if (!contract) {
      missingContract.value = true
      return
    }
    editor.value = createEditor(contract)
    previewUrl.value = url

    const markDirty = (): void => {
      if (!editor.value || saving.value) {
        return
      }
      editor.value.state.dirty = true
      scheduleSave()
    }

    watch(() => editor.value?.state.contract.choices, markDirty, { deep: true })
    watch(() => editor.value?.state.contract.effects, markDirty, { deep: true })
    watch(() => editor.value?.state.contract.components, markDirty, { deep: true })
  } catch (error) {
    loadError.value = describe(error)
  } finally {
    loading.value = false
  }
})

async function onLock(): Promise<void> {
  const current = editor.value
  if (!current) {
    return
  }
  if (saveTimer !== undefined) {
    clearTimeout(saveTimer)
    saveTimer = undefined
  }
  saving.value = true
  try {
    await saveContract(current.serialize())
    current.markSaved()
    const result = await lockContract()
    const fresh = await fetchContract()
    if (fresh?.lock) {
      current.markLocked(fresh.lock)
    }
    reviewOpen.value = false
    lockResult.value = result
    banner.value = `Locked ${result.hash.slice(0, 23)}…`
  } catch (error) {
    saveError.value = describe(error)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="app">
    <header class="topbar">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true" />
        <span>Design contract</span>
      </div>
      <span v-if="editor" class="project">{{ editor.state.contract.project.name }}</span>
      <span v-if="editor" class="pill" :class="{ locked }">{{ statusLabel }}</span>
      <span v-if="editor && editor.state.contract.lock" class="hash">{{
        editor.state.contract.lock.hash.slice(0, 19)
      }}…</span>
      <span v-if="saving" class="save-state">Saving…</span>
      <span v-else-if="saveError" class="save-state error" role="alert">{{ saveError }}</span>
    </header>

    <p v-if="banner" class="banner" role="status">{{ banner }}</p>

    <section v-if="lockResult" class="receipt" aria-label="Lock receipt">
      <p class="receipt-title">
        <strong>Locked</strong>
        <code>{{ lockResult.hash }}</code>
      </p>
      <p class="muted">Locked at {{ lockResult.lockedAt }}</p>
      <ul class="receipt-files">
        <li v-for="file in lockResult.artifacts" :key="file"><code>{{ file }}</code></li>
      </ul>
    </section>

    <main v-if="editor" class="workspace">
      <aside class="rail">
        <ControlPanel :editor="editor" />
      </aside>
      <PreviewFrame :editor="editor" :preview-url="previewUrl" />
    </main>

    <main v-else class="state-screen">
      <p v-if="loading">Loading the contract…</p>
      <template v-else-if="missingContract">
        <h1>No design contract yet</h1>
        <p>Create one from the project root, then reload this page:</p>
        <code>sp-design init</code>
        <p class="muted">
          The dashboard edits an existing contract. It never invents one for you.
        </p>
      </template>
      <template v-else>
        <h1>The dashboard could not start</h1>
        <p role="alert">{{ loadError }}</p>
      </template>
    </main>

    <LockBar v-if="editor" :editor="editor" @review="reviewOpen = true" />
    <LockReview
      v-if="editor"
      :editor="editor"
      :open="reviewOpen"
      @close="reviewOpen = false"
      @lock="onLock"
    />
  </div>
</template>
