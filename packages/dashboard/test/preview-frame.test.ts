import { describe, expect, it } from 'vitest'
import PreviewFrame from '../src/components/PreviewFrame.vue'
import { makeContract } from './fixtures.js'
import { mountWithStore } from './store.js'

function mountFrame() {
  const { store, wrapper } = mountWithStore(PreviewFrame, makeContract(), { previewUrl: null })
  return { editor: store, wrapper }
}

describe('preview theme switch', () => {
  it('renders as the last control in the preview bar', () => {
    const { wrapper } = mountFrame()
    const bar = wrapper.find('.preview-bar')
    const children = bar.element.children
    const last = children[children.length - 1] as HTMLElement
    expect(last.classList.contains('theme-switch')).toBe(true)
    expect(last.getAttribute('aria-label')).toBe('Preview theme')
  })

  it('offers system, light, and dark with the active state', async () => {
    const { wrapper } = mountFrame()
    const buttons = wrapper.findAll('.theme-switch button')
    expect(buttons.map((button) => button.text())).toEqual(['System', 'Light', 'Dark'])
    expect(buttons[0]?.attributes('aria-pressed')).toBe('true')

    await buttons[2]?.trigger('click')
    expect(buttons[2]?.attributes('aria-pressed')).toBe('true')
    expect(buttons[0]?.attributes('aria-pressed')).toBe('false')
  })

  it('does not introduce a text input', () => {
    const { wrapper } = mountFrame()
    expect(wrapper.findAll('input[type="text"], textarea')).toHaveLength(0)
  })
})
