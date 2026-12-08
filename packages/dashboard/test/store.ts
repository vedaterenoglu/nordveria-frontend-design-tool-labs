import { createPinia } from 'pinia'
import { mount } from '@vue/test-utils'
import type { Component } from 'vue'
import type { Contract } from '@sp-labs/design-core'
import { useContractStore } from '../src/stores/contract'

export function createTestStore(contract: Contract, etag: string | null = null) {
  const pinia = createPinia()
  const store = useContractStore(pinia)
  store.hydrate(contract, etag)
  return { pinia, store }
}

export function mountWithStore(
  component: Component,
  contract: Contract,
  props: Record<string, unknown> = {}
) {
  const { pinia, store } = createTestStore(contract)
  const wrapper = mount(component, { props, global: { plugins: [pinia] } })
  return { pinia, store, wrapper }
}
