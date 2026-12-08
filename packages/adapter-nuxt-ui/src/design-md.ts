import type { Contract, GeneratedFile } from '@sp-labs/design-core'
import { resolveDesign } from './token-map.js'

export function generateDesignDoc(contract: Contract): GeneratedFile {
  const design = resolveDesign(contract)
  const { palette, typography, spacing, density, radius, motion, shell } = design
  const lock = contract.lock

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
    `Locked: ${lock?.lockedAt ?? 'not locked'} by ${lock?.lockedBy ?? 'unknown'}`,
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
    '## Rules for every agent',
    '',
    '1. Use Nuxt UI components for every button, input, select, card, and table. Do not hand-roll raw `<button>` or `<input>` elements.',
    '2. Reference `--sp-*` tokens and Nuxt UI variables instead of literal colors, spacing values, radii, or durations.',
    '3. Do not edit `generated.css`, `generated.app-config.ts`, or this file by hand. Change the choices through the dashboard and re-lock.',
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
