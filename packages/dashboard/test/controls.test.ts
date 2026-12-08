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
      'Element motion',
      'Navigation'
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

  it('offers eleven palettes with previews from their scales', () => {
    const { wrapper } = mountPanel()
    const palette = wrapper
      .findAll('fieldset')
      .find((field) => field.find('legend').text() === 'Palette')
    expect(palette).toBeDefined()
    if (!palette) {
      return
    }

    expect(palette.findAll('input[name="palette"]')).toHaveLength(11)
    const labels = palette.findAll('.option-label').map((label) => label.text())
    expect(labels).toEqual([
      'Forest Slate',
      'Harbor Blue',
      'Studio Amber',
      'Violet',
      'Royal Purple',
      'Plum',
      'Mauve',
      'Classic Navy',
      'Midnight',
      'Steel Navy',
      'Sapphire'
    ])

    const violet = palette
      .findAll('label.option')
      .find((label) => label.find('input').attributes('value') === 'violet')
    const styles = violet?.findAll('.swatch').map((swatch) => swatch.attributes('style') ?? '')
    const styleText = styles?.join(' ') ?? ''
    expect(styleText).toMatch(/#8b5cf6|139, 92, 246/)
    expect(styleText).toMatch(/#e4e4e7|228, 228, 231/)
  })

  it('shows the navy palette swatches from their scales', () => {
    const { wrapper } = mountPanel()
    const palette = wrapper
      .findAll('fieldset')
      .find((field) => field.find('legend').text() === 'Palette')
    const navy = palette
      ?.findAll('label.option')
      .find((label) => label.find('input').attributes('value') === 'classic-navy')
    const styleText = navy?.findAll('.swatch').map((swatch) => swatch.attributes('style') ?? '').join(' ')
    expect(styleText).toMatch(/#60a5fa|96, 165, 250/)
    expect(styleText).toMatch(/#172554|23, 37, 84/)
  })

  it('selecting a navy palette updates the summary', async () => {
    const { editor, wrapper } = mountPanel()
    await wrapper.find('input[name="palette"][value="classic-navy"]').setValue()
    expect(editor.state.contract.choices.palette.id).toBe('classic-navy')
    expect(wrapper.find('p.summary').text()).toContain('Classic Navy palette')
  })

  it('selecting a purple palette updates the summary', async () => {
    const { editor, wrapper } = mountPanel()
    await wrapper.find('input[name="palette"][value="violet"]').setValue()
    expect(editor.state.contract.choices.palette.id).toBe('violet')
    expect(wrapper.find('p.summary').text()).toContain('Violet palette')
  })

  it('offers the navigation component options and updates the summary', async () => {
    const { editor, wrapper } = mountPanel()
    const navigation = wrapper
      .findAll('fieldset')
      .find((field) => field.find('legend').text() === 'Navigation')
    expect(navigation?.findAll('input[name="navigation"]')).toHaveLength(2)

    await wrapper.find('input[name="navigation"][value="glass-gradient"]').setValue()
    expect(editor.state.contract.components?.navigation.id).toBe('glass-gradient')
    expect(wrapper.find('p.summary').text()).toContain('Glass gradient navigation')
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
