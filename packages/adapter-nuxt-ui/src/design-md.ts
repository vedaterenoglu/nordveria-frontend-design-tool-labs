import type { Contract, GeneratedFile } from '@sp-labs/design-core'
import { resolveDesign } from './token-map.js'
import { findPreset, resolveComponents, resolveEffects } from '@sp-labs/design-core'

export function generateDesignDoc(contract: Contract): GeneratedFile {
  const design = resolveDesign(contract)
  const { palette, typography, spacing, density, radius, motion, shell } = design
  const effects = resolveEffects(contract)
  const components = resolveComponents(contract)
  const effectLabel = (category: 'surface' | 'hover' | 'pointer' | 'entrance'): string =>
    findPreset(category, effects[category].id)?.label ?? effects[category].id
  const navigationLabel =
    findPreset('navigation', components.navigation.id)?.label ?? components.navigation.id
  const rows: (readonly [string, string, string])[] = [
    ['Palette', palette.label, palette.summary],
    ['Typography', typography.label, typography.summary],
    ['Spacing', spacing.sectionSpacePx + 'px sections', 'Slider step ' + String(contract.choices.spacing.step ?? 1)],
    ['Density', density.label, density.summary],
    ['Corners', radius.md + ' base radius', 'Slider step ' + String(contract.choices.radius.step ?? 1)],
    ['Motion', motion.label, motion.summary],
    ['Shell', shell.label, shell.summary]
  ]

  const lines = [
    '# Design contract',
    '',
    `Project: ${contract.project.name}`,
    '',
    `Contract hash: ${design.contractHash}`,
    '',
    '## Choices',
    '',
    '| Category | Choice | Notes |',
    '| --- | --- | --- |',
    ...rows.map(([category, choice, notes]) => `| ${category} | ${choice} | ${notes} |`),
    '',
    '## Resolved values',
    '',
    `- Primary: ${palette.primary['600']} (600), dark mode ${palette.primary['400']} (400)`,
    `- Neutral: ${palette.neutral['500']} (500)`,
    `- Body font: ${typography.bodyStack}`,
    `- Display font: ${typography.displayStack}`,
    `- Type base: ${typography.baseSizePx}px at ratio ${typography.scaleRatio}, line height ${typography.lineHeight}`,
    `- Spacing scale: ${spacing.values.join(', ')} px`,
    `- Section spacing: ${spacing.sectionSpacePx}px`,
    `- Control height: ${density.controlHeightPx}px (compact ${density.compactHeightPx}px)`,
    `- Radius: sm ${radius.sm}, md ${radius.md}, lg ${radius.lg}, panel ${radius.panel}`,
    `- Motion: fast ${motion.fastMs}ms, normal ${motion.normalMs}ms, easing ${motion.easing}`,
    `- Container: ${shell.containerMaxPx}px, header ${shell.headerHeightPx}px, navigation ${shell.navigation}`,
    '',
    '## Effects',
    '',
    `- Surface: ${effectLabel('surface')} — add \`data-sp-surface\` to the page wrapper.`,
    `- Hover: ${effectLabel('hover')} — add \`data-sp-hover\` to interactive cards and buttons.`,
    `- Pointer: ${effectLabel('pointer')} — add \`data-sp-pointer\` to the surfaces that should react.` +
      (effects.pointer.id === 'spotlight'
        ? ` Include \`${contract.paths.effectsJs ?? 'design/effects.js'}\` for pointer-follow.`
        : ''),
    `- Element motion: ${effectLabel('entrance')} — add \`data-sp-motion\` to sections that should enter.`,
    '',
    'Hover styles apply only on devices with a hovering pointer, and all motion is disabled under',
    '`prefers-reduced-motion: reduce`. The hooks are the same in every framework; the generated',
    '`effects.css` contains only plain CSS.',
    '',
    '## Components',
    '',
    `- Navigation: ${navigationLabel}. Use \`[data-sp-nav]\` on the header and \`[data-sp-nav-item]\` on its links.` +
      (components.navigation.id === 'glass-gradient'
        ? ' The bar is translucent with a left-to-right gradient, hover lift, and pointer spotlight.'
        : ''),
    '',
    'All enabled buttons, `[role="button"]` elements, and `[data-sp-hover]` elements use a hand cursor;',
    'disabled buttons do not. Navigation layout and menu behaviour remain application concerns.',
    '',
    '## Rules for every agent',
    '',
    '1. Use Nuxt UI components for every button, input, select, card, and table. Do not hand-roll raw `<button>` or `<input>` elements.',
    '2. Reference `--sp-*` tokens and Nuxt UI variables instead of literal colors, spacing values, radii, or durations.',
    '3. Do not edit `generated.css`, `generated.app-config.ts`, `effects.css`, `effects.js`, `components.css`, or this file by hand. Change the choices through the dashboard and re-lock.',
    '4. Keep light and dark modes working; the generated variables define both.',
    '5. Respect the reduced-motion override; never animate beyond `--sp-motion-*` values.',
    '',
    '## Commands',
    '',
    '```sh',
    'sp-design design   # open the visual dashboard',
    'sp-design build    # regenerate the artifacts from the locked contract',
    'sp-design check    # verify the lock and the generated files',
    '```',
    ''
  ]

  return {
    path: contract.paths.designDoc,
    content: `${lines.join('\n')}\n`
  }
}
