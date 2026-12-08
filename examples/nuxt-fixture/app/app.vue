<template>
  <UApp>
    <header data-sp-nav>
      <div class="fixture-bar">
        <NuxtLink to="/" class="fixture-brand" data-sp-nav-item>Fixture</NuxtLink>
        <nav class="fixture-nav">
          <NuxtLink to="/" data-sp-nav-item>Overview</NuxtLink>
          <NuxtLink to="/form" data-sp-nav-item>Form</NuxtLink>
        </nav>
      </div>
    </header>
    <main class="fixture-main" data-sp-surface>
      <NuxtPage />
    </main>
  </UApp>
</template>

<style scoped>
.fixture-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  max-width: var(--ui-container, 896px);
  margin: 0 auto;
  padding: 16px var(--sp-content-padding, 24px);
}

.fixture-brand {
  font-weight: 600;
}

.fixture-nav {
  display: flex;
  gap: 12px;
  margin-left: auto;
  font-size: 14px;
}

.fixture-main {
  max-width: var(--ui-container, 896px);
  margin: 0 auto;
  padding: 24px var(--sp-content-padding, 24px) 64px;
}
</style>
