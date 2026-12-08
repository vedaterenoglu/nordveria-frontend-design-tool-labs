<template>
  <section class="stack" data-sp-motion>
    <p class="eyebrow">Design contract fixture</p>
    <h1>A real page for the live preview</h1>
    <p class="lede">
      Every control in the dashboard edits tokens that this page consumes. Buttons and inputs are
      Nuxt UI components, so the preview is the application, not a mock.
    </p>
    <div class="row">
      <UButton data-sp-hover>Primary action</UButton>
      <UButton data-sp-hover color="neutral" variant="outline">Secondary</UButton>
    </div>
    <UCard data-sp-pointer data-sp-hover>
      <template #header>
        <h2 class="card-title">Newsletter</h2>
      </template>
      <div class="row">
        <UInput placeholder="you@example.com" aria-label="Email address" />
        <UButton variant="soft">Subscribe</UButton>
      </div>
    </UCard>
  </section>
</template>

<style scoped>
.stack {
  display: flex;
  flex-direction: column;
  gap: var(--sp-space-4, 16px);
}

.eyebrow {
  margin: 0;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ui-text-muted);
}

h1 {
  margin: 0;
  font-size: 32px;
  line-height: 1.2;
}

.lede {
  max-width: 60ch;
  margin: 0;
  color: var(--ui-text-muted);
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-inline-gap, 12px);
}

.card-title {
  margin: 0;
  font-size: 16px;
}
</style>
