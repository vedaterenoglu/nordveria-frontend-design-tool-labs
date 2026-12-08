import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ControlPanel from '../src/components/ControlPanel.vue'
import { createEditor } from '../src/state/contract'
import { makeContract } from './fixtures'

function mountPanel(): {
  editor: ReturnType<typeof createEditor>
  wrapper: ReturnType<typeof mount>
} {
  const editor = createEditor(makeContract())
  const wrapper = mount(ControlPanel, { props: { editor } })
  return { editor, wrapper }
}

describe('control panel', () => {
  it('renders all seven categories', () => {
    const { wrapper } = mountPanel()
    const legends = wrapper.findAll('fieldset legend').map((legend) => legend.text())
    expect(legends).toEqual([
      'Palette',
      'Typography',
      'Spacing rhythm',
      'Density',
      'Corners',
      'Motion',
      'Shell composition',
      'Surface',
      'Hover',
      'Pointer',
      'Element motion'
    ])
  })

  it('uses only radio and range inputs', () => {
    const { wrapper } = mountPanel()
    const inputs = wrapper.findAll('input')
    expect(inputs.length).toBeGreaterThan(0)
    for (const input of inputs) {
      expect(['radio', 'range']).toContain(input.attributes('type'))
    }
    expect(wrapper.findAll('input[type="text"], textarea')).toHaveLength(0)
  })

  it('selecting a palette updates the editor', async () => {
    const { editor, wrapper } = mountPanel()
    await wrapper.find('input[name="palette"][value="harbor-blue"]').setValue()
    expect(editor.state.contract.choices.palette.id).toBe('harbor-blue')
    expect(editor.state.dirty).toBe(true)
  })

  it('moving the spacing slider changes the spacing step', async () => {
    const { editor, wrapper } = mountPanel()
    const slider = wrapper.find('input[aria-label="Spacing scale"]')
    await slider.setValue('3')
    expect(editor.stepOf('spacing')).toBe(3)
  })

  it('moving the corner slider changes the radius step', async () => {
    const { editor, wrapper } = mountPanel()
    const slider = wrapper.find('input[aria-label="Corner rounding"]')
    await slider.setValue('2')
    expect(editor.stepOf('radius')).toBe(2)
  })

  it('selecting an effect updates the contract and summary', async () => {
    const { editor, wrapper } = mountPanel()
    await wrapper.find('input[name="surface"][value="diagonal-bold"]').setValue()
    await wrapper.find('input[name="hover"][value="lift"]').setValue()
    expect(editor.state.contract.effects?.surface.id).toBe('diagonal-bold')
    expect(editor.state.contract.effects?.hover.id).toBe('lift')
    expect(wrapper.find('p.summary').text()).toContain('Diagonal, bold surface')
    expect(wrapper.find('p.summary').text()).toContain('Lift hover')
  })

  it('renders a visual preview for each effect control', () => {
    const { wrapper } = mountPanel()
    expect(wrapper.find('.surface-swatch').exists()).toBe(true)
    expect(wrapper.find('.hover-swatch').exists()).toBe(true)
    expect(wrapper.find('.pointer-swatch').exists()).toBe(true)
    expect(wrapper.find('.entrance-swatch').exists()).toBe(true)
  })

  it('announces the current summary', () => {
    const { wrapper } = mountPanel()
    const summary = wrapper.find('p.summary')
    expect(summary.attributes('aria-live')).toBe('polite')
    expect(summary.text()).toContain('Forest Slate palette')
    expect(summary.text()).toContain('Public Sans typography')
  })
})
