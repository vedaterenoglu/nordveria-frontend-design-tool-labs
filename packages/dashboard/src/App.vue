<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { fetchPreviewUrl, type LockResult } from './api'
import { useContractStore } from './stores/contract'
import ControlPanel from './components/ControlPanel.vue'
import PreviewFrame from './components/PreviewFrame.vue'
import LockBar from './components/LockBar.vue'
import LockReview from './components/LockReview.vue'

const store = useContractStore()
const previewUrl = ref<string | null>(null)
const reviewOpen = ref(false)
const banner = ref<string | null>(null)
const lockResult = ref<LockResult | null>(null)

const statusLabel = computed(() => (store.locked ? 'Locked' : 'Draft'))

onMounted(async () => {
  // Resolve the preview URL before the contract renders the frame, so the
  // PreviewFrame mounts with a target origin already available.
  previewUrl.value = await fetchPreviewUrl().catch(() => null)
  await store.load()
})

async function onLock(): Promise<void> {
  try {
    const result = await store.lock()
    reviewOpen.value = false
    lockResult.value = result
    banner.value = `Locked ${result.hash.slice(0, 23)}…`
  } catch (error) {
    store.saveError = error instanceof Error ? error.message : 'Unexpected error'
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
      <span v-if="store.contract" class="project">{{ store.contract.project.name }}</span>
      <span v-if="store.contract" class="pill" :class="{ locked: store.locked }">{{
        statusLabel
      }}</span>
      <span v-if="store.contract && store.contract.lock" class="hash">{{
        store.contract.lock.hash.slice(0, 19)
      }}…</span>
      <span v-if="store.saving" class="save-state">Saving…</span>
      <span v-else-if="store.saveError" class="save-state error" role="alert">{{
        store.saveError
      }}</span>
    </header>

    <p v-if="banner" class="banner" role="status">{{ banner }}</p>
    <p v-if="store.conflict" class="banner warning" role="status">{{ store.conflict }}</p>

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

    <main v-if="store.contract" class="workspace">
      <aside class="rail">
        <ControlPanel />
      </aside>
      <PreviewFrame :preview-url="previewUrl" />
    </main>

    <main v-else class="state-screen">
      <p v-if="store.loading">Loading the contract…</p>
      <template v-else-if="store.missingContract">
        <h1>No design contract yet</h1>
        <p>Create one from the project root, then reload this page:</p>
        <code>sp-design init</code>
        <p class="muted">
          The dashboard edits an existing contract. It never invents one for you.
        </p>
      </template>
      <template v-else>
        <h1>The dashboard could not start</h1>
        <p role="alert">{{ store.loadError }}</p>
      </template>
    </main>

    <LockBar v-if="store.contract" @review="reviewOpen = true" />
    <LockReview
      v-if="store.contract"
      :open="reviewOpen"
      @close="reviewOpen = false"
      @lock="onLock"
    />
  </div>
</template>
