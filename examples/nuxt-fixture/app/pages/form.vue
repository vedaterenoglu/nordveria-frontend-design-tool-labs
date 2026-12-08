<template>
  <section class="stack">
    <h1>Request a quote</h1>
    <p class="lede">A form screen so density, radius, and spacing changes are visible on real controls.</p>

    <UFormField label="Company name" name="company">
      <UInput placeholder="Nordveria AB" class="wide" />
    </UFormField>

    <UFormField label="Contact email" name="email">
      <UInput type="email" placeholder="you@example.com" class="wide" />
    </UFormField>

    <UFormField label="Quantity" name="quantity">
      <USelect :items="[10, 50, 100, 500]" class="wide" />
    </UFormField>

    <div class="row">
      <UButton data-sp-hover>Send request</UButton>
      <UButton color="neutral" variant="ghost">Cancel</UButton>
    </div>
  </section>
</template>

<style scoped>
.stack {
  display: flex;
  flex-direction: column;
  gap: var(--sp-space-4, 16px);
  max-width: 520px;
}

h1 {
  margin: 0;
  font-size: 28px;
}

.lede {
  margin: 0;
  color: var(--ui-text-muted);
}

.wide {
  width: 100%;
}

.row {
  display: flex;
  gap: var(--sp-inline-gap, 12px);
}
</style>
