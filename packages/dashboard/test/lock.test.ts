import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import LockBar from '../src/components/LockBar.vue'
import LockReview from '../src/components/LockReview.vue'
import { createEditor } from '../src/state/contract'
import { lockedContract, makeContract } from './fixtures'

describe('lock bar', () => {
  it('invites a first lock', () => {
    const editor = createEditor(makeContract())
    const wrapper = mount(LockBar, { props: { editor } })
    expect(wrapper.find('button').text()).toBe('Review and lock')
    expect(wrapper.text()).toContain('Draft — not locked')
  })

  it('emits review when clicked', async () => {
    const editor = createEditor(makeContract())
    const wrapper = mount(LockBar, { props: { editor } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('review')).toHaveLength(1)
  })

  it('shows a re-lock invitation after a locked contract changes', async () => {
    const editor = createEditor(lockedContract())
    const wrapper = mount(LockBar, { props: { editor } })
    expect(wrapper.find('button').text()).toBe('Review contract')

    editor.choose('density', 'compact')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('button').text()).toBe('Review changes and re-lock')
    expect(editor.changedCategories()).toEqual(['density'])
  })
})

describe('lock review', () => {
  it('shows the summary and choice table', () => {
    const editor = createEditor(makeContract())
    const wrapper = mount(LockReview, { props: { editor, open: true } })
    expect(wrapper.find('p.review-summary').text()).toContain('Forest Slate palette')
    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(7)
    expect(wrapper.text()).toContain('Public Sans')
  })

  it('locks a draft without a confirmation checkbox', async () => {
    const editor = createEditor(makeContract())
    const wrapper = mount(LockReview, { props: { editor, open: true } })
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(false)

    const button = wrapper.findAll('button').find((candidate) => candidate.text() === 'Lock contract')
    expect(button?.attributes('disabled')).toBeUndefined()
    await button?.trigger('click')
    expect(wrapper.emitted('lock')).toHaveLength(1)
  })

  it('requires confirmation before re-locking', async () => {
    const editor = createEditor(lockedContract())
    editor.choose('radius', 'sharp')
    const wrapper = mount(LockReview, { props: { editor, open: true } })

    const button = wrapper.findAll('button').find((candidate) => candidate.text() === 'Re-lock contract')
    expect(button?.attributes('disabled')).toBeDefined()

    await wrapper.find('input[type="checkbox"]').setValue(true)
    expect(button?.attributes('disabled')).toBeUndefined()

    await button?.trigger('click')
    expect(wrapper.emitted('lock')).toHaveLength(1)
  })

  it('disables re-locking when a locked contract is unchanged', async () => {
    const editor = createEditor(lockedContract())
    const wrapper = mount(LockReview, { props: { editor, open: true } })
    const button = wrapper.findAll('button').find((candidate) => candidate.text() === 'Re-lock contract')
    expect(button?.attributes('disabled')).toBeDefined()

    await wrapper.find('input[type="checkbox"]').setValue(true)
    expect(button?.attributes('disabled')).toBeDefined()
  })

  it('allows repairing a lock that no longer matches the choices', async () => {
    const stale = lockedContract()
    stale.choices.density = { id: 'compact' }
    const editor = createEditor(stale)
    expect(editor.changedCategories()).toEqual([])

    const wrapper = mount(LockReview, { props: { editor, open: true } })
    const button = wrapper.findAll('button').find((candidate) => candidate.text() === 'Re-lock contract')
    expect(button?.attributes('disabled')).toBeDefined()

    await wrapper.find('input[type="checkbox"]').setValue(true)
    expect(button?.attributes('disabled')).toBeUndefined()
  })

  it('shows the selected effect rows with a real detail value', () => {
    const editor = createEditor(
      lockedContract({
        effects: {
          surface: { id: 'diagonal-bold' },
          hover: { id: 'lift' },
          pointer: { id: 'spotlight' },
          entrance: { id: 'fade-up' }
        }
      })
    )
    const wrapper = mount(LockReview, { props: { editor, open: true } })
    const surfaceRow = wrapper.findAll('tbody tr').find((row) => row.text().includes('Surface'))
    expect(surfaceRow?.text()).toContain('Diagonal, bold')
    expect(surfaceRow?.text()).toContain('selected')
  })

  it('lists the categories changed since the lock was loaded', () => {
    const editor = createEditor(lockedContract())
    editor.choose('shell', 'wide')
    const wrapper = mount(LockReview, { props: { editor, open: true } })
    const changed = wrapper.find('.changed')
    expect(changed.text()).toContain('Shell')
  })

  it('closes on request', async () => {
    const editor = createEditor(makeContract())
    const wrapper = mount(LockReview, { props: { editor, open: true } })
    const cancel = wrapper.findAll('button').find((candidate) => candidate.text() === 'Cancel')
    await cancel?.trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })
})
