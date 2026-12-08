import type {
  Contract,
  DensityPreset,
  MotionPreset,
  PalettePreset,
  RadiusVariant,
  ShellPreset,
  SpacingPreset,
  TypographyPreset
} from '@sp-labs/design-core'
import { SHADES, findPreset } from '@sp-labs/design-core'

export const VERIFIED_EXACT_VARIABLES: readonly string[] = [
  '--ui-primary',
  '--ui-bg',
  '--ui-bg-muted',
  '--ui-text',
  '--ui-text-muted',
  '--ui-border',
  '--ui-border-muted',
  '--ui-radius',
  '--ui-container',
  '--ui-header-height'
]

const SHADE_PATTERN = /^--ui-color-(primary|neutral)-(\d+)$/

export function isVerifiedUiVariable(name: string): boolean {
  if (VERIFIED_EXACT_VARIABLES.includes(name)) {
    return true
  }
  const match = SHADE_PATTERN.exec(name)
  if (!match) {
    return false
  }
  return (SHADES as readonly string[]).includes(match[2] ?? '')
}

export interface ResolvedSpacing {
  readonly values: readonly number[]
  readonly sectionSpacePx: number
}

export interface ResolvedDesign {
  readonly contractHash: string
  readonly palette: PalettePreset
  readonly typography: TypographyPreset
  readonly spacing: ResolvedSpacing
  readonly density: DensityPreset
  readonly radius: RadiusVariant
  readonly motion: MotionPreset
  readonly shell: ShellPreset
}

function at<T>(values: readonly T[], index: number, fallback: T): T {
  return values[index] ?? fallback
}

function requirePreset<C extends Parameters<typeof findPreset>[0]>(
  category: C,
  id: string
): NonNullable<ReturnType<typeof findPreset<C>>> {
  const preset = findPreset(category, id)
  if (!preset) {
    throw new Error(`contract references unknown ${category} preset "${id}"`)
  }
  return preset
}

function resolveSpacing(preset: SpacingPreset, step: number): ResolvedSpacing {
  const scale = at(preset.scales, step, 1)
  return {
    values: preset.steps.map((value) => Math.round(value * scale)),
    sectionSpacePx: Math.round(preset.sectionSpacePx * scale)
  }
}

export function resolveDesign(contract: Contract): ResolvedDesign {
  const palette = requirePreset('palette', contract.choices.palette.id)
  const typography = requirePreset('typography', contract.choices.typography.id)
  const spacingPreset = requirePreset('spacing', contract.choices.spacing.id)
  const density = requirePreset('density', contract.choices.density.id)
  const radiusPreset = requirePreset('radius', contract.choices.radius.id)
  const motion = requirePreset('motion', contract.choices.motion.id)
  const shell = requirePreset('shell', contract.choices.shell.id)

  const radiusStep = contract.choices.radius.step ?? 1
  const spacingStep = contract.choices.spacing.step ?? 1

  return {
    contractHash: contract.lock?.hash ?? 'unlocked',
    palette,
    typography,
    spacing: resolveSpacing(spacingPreset, spacingStep),
    density,
    radius: at(radiusPreset.variants, radiusStep, radiusPreset.variants[0] ?? {
      sm: '0',
      md: '0',
      lg: '0',
      panel: '0'
    }),
    motion,
    shell
  }
}
