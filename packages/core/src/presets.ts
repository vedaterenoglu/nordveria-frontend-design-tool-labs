import type { ChoiceCategory, ComponentCategory, Components, EffectCategory, Effects } from './schema.js'
import { DEFAULT_COMPONENTS, DEFAULT_EFFECTS } from './schema.js'

export const SHADES = [
  '50',
  '100',
  '200',
  '300',
  '400',
  '500',
  '600',
  '700',
  '800',
  '900',
  '950'
] as const

export type Shade = (typeof SHADES)[number]
export type ShadeScale = Record<Shade, string>

export interface PalettePreset {
  readonly id: string
  readonly label: string
  readonly summary: string
  readonly family: string
  readonly neutralFamily: string
  readonly primary: ShadeScale
  readonly neutral: ShadeScale
  readonly light: SurfaceScale
  readonly dark: SurfaceScale
}

export interface SurfaceScale {
  readonly bg: string
  readonly bgMuted: string
  readonly text: string
  readonly textMuted: string
  readonly border: string
}

export interface TypographyPreset {
  readonly id: string
  readonly label: string
  readonly summary: string
  readonly displayStack: string
  readonly bodyStack: string
  readonly monoStack: string
  readonly scaleRatio: number
  readonly baseSizePx: number
  readonly lineHeight: number
}

export interface SpacingPreset {
  readonly id: string
  readonly label: string
  readonly summary: string
  readonly steps: readonly number[]
  readonly scales: readonly number[]
  readonly sectionSpacePx: number
}

export interface DensityPreset {
  readonly id: string
  readonly label: string
  readonly summary: string
  readonly controlHeightPx: number
  readonly compactHeightPx: number
  readonly rowHeightPx: number
  readonly inlineGapPx: number
  readonly fontScale: number
}

export interface RadiusVariant {
  readonly sm: string
  readonly md: string
  readonly lg: string
  readonly panel: string
}

export interface RadiusPreset {
  readonly id: string
  readonly label: string
  readonly summary: string
  readonly variants: readonly RadiusVariant[]
}

export interface MotionPreset {
  readonly id: string
  readonly label: string
  readonly summary: string
  readonly fastMs: number
  readonly normalMs: number
  readonly easing: string
}

export interface ShellPreset {
  readonly id: string
  readonly label: string
  readonly summary: string
  readonly containerMaxPx: number
  readonly headerHeightPx: number
  readonly contentPaddingPx: number
  readonly navigation: 'inline' | 'stacked' | 'sidebar'
}

export interface EffectPreset {
  readonly id: string
  readonly label: string
  readonly summary: string
}

export type ComponentPreset = EffectPreset

export interface PresetCatalog {
  readonly palette: readonly PalettePreset[]
  readonly typography: readonly TypographyPreset[]
  readonly spacing: readonly SpacingPreset[]
  readonly density: readonly DensityPreset[]
  readonly radius: readonly RadiusPreset[]
  readonly motion: readonly MotionPreset[]
  readonly shell: readonly ShellPreset[]
  readonly surface: readonly EffectPreset[]
  readonly hover: readonly EffectPreset[]
  readonly pointer: readonly EffectPreset[]
  readonly entrance: readonly EffectPreset[]
  readonly navigation: readonly ComponentPreset[]
}

const slate: ShadeScale = {
  '50': '#f8fafc',
  '100': '#f1f5f9',
  '200': '#e2e8f0',
  '300': '#cbd5e1',
  '400': '#94a3b8',
  '500': '#64748b',
  '600': '#475569',
  '700': '#334155',
  '800': '#1e293b',
  '900': '#0f172a',
  '950': '#020617'
}

const stone: ShadeScale = {
  '50': '#fafaf9',
  '100': '#f5f5f4',
  '200': '#e7e5e4',
  '300': '#d6d3d1',
  '400': '#a8a29e',
  '500': '#78716c',
  '600': '#57534e',
  '700': '#44403c',
  '800': '#292524',
  '900': '#1c1917',
  '950': '#0c0a09'
}

const green: ShadeScale = {
  '50': '#f0fdf4',
  '100': '#dcfce7',
  '200': '#bbf7d0',
  '300': '#86efac',
  '400': '#4ade80',
  '500': '#22c55e',
  '600': '#16a34a',
  '700': '#15803d',
  '800': '#166534',
  '900': '#14532d',
  '950': '#052e16'
}

const blue: ShadeScale = {
  '50': '#eff6ff',
  '100': '#dbeafe',
  '200': '#bfdbfe',
  '300': '#93c5fd',
  '400': '#60a5fa',
  '500': '#3b82f6',
  '600': '#2563eb',
  '700': '#1d4ed8',
  '800': '#1e40af',
  '900': '#1e3a8a',
  '950': '#172554'
}

const amber: ShadeScale = {
  '50': '#fffbeb',
  '100': '#fef3c7',
  '200': '#fde68a',
  '300': '#fcd34d',
  '400': '#fbbf24',
  '500': '#f59e0b',
  '600': '#d97706',
  '700': '#b45309',
  '800': '#92400e',
  '900': '#78350f',
  '950': '#451a03'
}


const zinc: ShadeScale = {
  '50': '#fafafa',
  '100': '#f4f4f5',
  '200': '#e4e4e7',
  '300': '#d4d4d8',
  '400': '#a1a1aa',
  '500': '#71717a',
  '600': '#52525b',
  '700': '#3f3f46',
  '800': '#27272a',
  '900': '#18181b',
  '950': '#09090b'
}

const gray: ShadeScale = {
  '50': '#f9fafb',
  '100': '#f3f4f6',
  '200': '#e5e7eb',
  '300': '#d1d5db',
  '400': '#9ca3af',
  '500': '#6b7280',
  '600': '#4b5563',
  '700': '#374151',
  '800': '#1f2937',
  '900': '#111827',
  '950': '#030712'
}


const violet: ShadeScale = {
  '50': '#f5f3ff',
  '100': '#ede9fe',
  '200': '#ddd6fe',
  '300': '#c4b5fd',
  '400': '#a78bfa',
  '500': '#8b5cf6',
  '600': '#7c3aed',
  '700': '#6d28d9',
  '800': '#5b21b6',
  '900': '#4c1d95',
  '950': '#2e1065'
}

const royalPurple: ShadeScale = {
  '50': '#faf5ff',
  '100': '#f3e8ff',
  '200': '#e9d5ff',
  '300': '#d8b4fe',
  '400': '#c084fc',
  '500': '#a855f7',
  '600': '#9333ea',
  '700': '#7e22ce',
  '800': '#6b21a8',
  '900': '#581c87',
  '950': '#3b0764'
}

const plum: ShadeScale = {
  '50': '#fdf4ff',
  '100': '#fae8ff',
  '200': '#f3d4fe',
  '300': '#e9b8fc',
  '400': '#d8b4fe',
  '500': '#a855f7',
  '600': '#7e22ce',
  '700': '#581c87',
  '800': '#4a1d6f',
  '900': '#3b0a5c',
  '950': '#2a0845'
}

const mauve: ShadeScale = {
  '50': '#f8f6fa',
  '100': '#f0ebf4',
  '200': '#e2d8e9',
  '300': '#cfc0da',
  '400': '#c7b3d6',
  '500': '#9c7fb0',
  '600': '#7a5c8e',
  '700': '#5f436f',
  '800': '#4a3457',
  '900': '#392842',
  '950': '#241a2b'
}


const classicNavy: ShadeScale = {
  '50': '#f8fbff',
  '100': '#eff6ff',
  '200': '#dbeafe',
  '300': '#bfdbfe',
  '400': '#93c5fd',
  '500': '#60a5fa',
  '600': '#1e3a8a',
  '700': '#172554',
  '800': '#111c44',
  '900': '#0b1433',
  '950': '#060d24'
}

const midnight: ShadeScale = {
  '50': '#f5f7fc',
  '100': '#e8ecf6',
  '200': '#ccd5e9',
  '300': '#b6c4e0',
  '400': '#93a7d9',
  '500': '#6f86c0',
  '600': '#1e2a55',
  '700': '#121a38',
  '800': '#0d1329',
  '900': '#090d1c',
  '950': '#050812'
}

const steelNavy: ShadeScale = {
  '50': '#f5f8fa',
  '100': '#e9eff4',
  '200': '#d3e0e9',
  '300': '#bccddb',
  '400': '#9fb3c8',
  '500': '#7f97ad',
  '600': '#334e68',
  '700': '#243b53',
  '800': '#1c2f42',
  '900': '#152433',
  '950': '#0e1822'
}

const sapphire: ShadeScale = {
  '50': '#eff6ff',
  '100': '#dbeafe',
  '200': '#bfdbfe',
  '300': '#93c5fd',
  '400': '#60a5fa',
  '500': '#3b82f6',
  '600': '#1d4ed8',
  '700': '#1e40af',
  '800': '#1e3a8a',
  '900': '#172554',
  '950': '#0f172a'
}

export const palettePresets: readonly PalettePreset[] = [
  {
    id: 'forest-slate',
    label: 'Forest Slate',
    summary: 'A calm green primary on slate neutrals for product and operations interfaces.',
    family: 'green',
    neutralFamily: 'slate',
    primary: green,
    neutral: slate,
    light: {
      bg: '#ffffff',
      bgMuted: '#f8fafc',
      text: '#0f172a',
      textMuted: '#475569',
      border: '#e2e8f0'
    },
    dark: {
      bg: '#020617',
      bgMuted: '#0f172a',
      text: '#f1f5f9',
      textMuted: '#94a3b8',
      border: '#1e293b'
    }
  },
  {
    id: 'harbor-blue',
    label: 'Harbor Blue',
    summary: 'A confident blue primary on slate neutrals for data-heavy applications.',
    family: 'blue',
    neutralFamily: 'slate',
    primary: blue,
    neutral: slate,
    light: {
      bg: '#ffffff',
      bgMuted: '#f8fafc',
      text: '#0f172a',
      textMuted: '#475569',
      border: '#e2e8f0'
    },
    dark: {
      bg: '#020617',
      bgMuted: '#0f172a',
      text: '#f1f5f9',
      textMuted: '#94a3b8',
      border: '#1e293b'
    }
  },
  {
    id: 'studio-amber',
    label: 'Studio Amber',
    summary: 'A warm amber primary on stone neutrals for editorial and studio sites.',
    family: 'amber',
    neutralFamily: 'stone',
    primary: amber,
    neutral: stone,
    light: {
      bg: '#fffdf7',
      bgMuted: '#fafaf9',
      text: '#1c1917',
      textMuted: '#57534e',
      border: '#e7e5e4'
    },
    dark: {
      bg: '#0c0a09',
      bgMuted: '#1c1917',
      text: '#fafaf9',
      textMuted: '#a8a29e',
      border: '#292524'
    }
  },
  {
    id: 'violet',
    label: 'Violet',
    summary: 'A vivid cool violet on zinc neutrals for modern product interfaces.',
    family: 'violet',
    neutralFamily: 'zinc',
    primary: violet,
    neutral: zinc,
    light: {
      bg: '#ffffff',
      bgMuted: '#fafafa',
      text: '#18181b',
      textMuted: '#52525b',
      border: '#e4e4e7'
    },
    dark: {
      bg: '#09090b',
      bgMuted: '#18181b',
      text: '#fafafa',
      textMuted: '#a1a1aa',
      border: '#27272a'
    }
  },
  {
    id: 'royal-purple',
    label: 'Royal Purple',
    summary: 'A saturated magenta-leaning purple on cool gray neutrals for bolder brands.',
    family: 'purple',
    neutralFamily: 'gray',
    primary: royalPurple,
    neutral: gray,
    light: {
      bg: '#ffffff',
      bgMuted: '#f9fafb',
      text: '#111827',
      textMuted: '#4b5563',
      border: '#e5e7eb'
    },
    dark: {
      bg: '#030712',
      bgMuted: '#111827',
      text: '#f9fafb',
      textMuted: '#9ca3af',
      border: '#1f2937'
    }
  },
  {
    id: 'plum',
    label: 'Plum',
    summary: 'A deep, warm plum purple on stone neutrals for editorial and premium sites.',
    family: 'fuchsia',
    neutralFamily: 'stone',
    primary: plum,
    neutral: stone,
    light: {
      bg: '#ffffff',
      bgMuted: '#fafaf9',
      text: '#1c1917',
      textMuted: '#57534e',
      border: '#e7e5e4'
    },
    dark: {
      bg: '#0c0a09',
      bgMuted: '#1c1917',
      text: '#fafaf9',
      textMuted: '#a8a29e',
      border: '#292524'
    }
  },
  {
    id: 'mauve',
    label: 'Mauve',
    summary: 'A muted, dusty mauve on stone neutrals for a quiet, sophisticated look.',
    family: 'purple',
    neutralFamily: 'stone',
    primary: mauve,
    neutral: stone,
    light: {
      bg: '#fdfcfe',
      bgMuted: '#f8f6fa',
      text: '#241a2b',
      textMuted: '#5f436f',
      border: '#e2d8e9'
    },
    dark: {
      bg: '#0d0b0e',
      bgMuted: '#1a171c',
      text: '#f4f0f6',
      textMuted: '#c7b3d6',
      border: '#2e2633'
    }
  },
  {
    id: 'classic-navy',
    label: 'Classic Navy',
    summary: 'A deep, saturated navy on slate neutrals for trustworthy product brands.',
    family: 'blue',
    neutralFamily: 'slate',
    primary: classicNavy,
    neutral: slate,
    light: {
      bg: '#ffffff',
      bgMuted: '#f8fafc',
      text: '#0f172a',
      textMuted: '#475569',
      border: '#e2e8f0'
    },
    dark: {
      bg: '#020617',
      bgMuted: '#0f172a',
      text: '#f1f5f9',
      textMuted: '#94a3b8',
      border: '#1e293b'
    }
  },
  {
    id: 'midnight',
    label: 'Midnight',
    summary: 'A near-black navy on cool slate neutrals for severe, low-key interfaces.',
    family: 'indigo',
    neutralFamily: 'slate',
    primary: midnight,
    neutral: slate,
    light: {
      bg: '#ffffff',
      bgMuted: '#f5f7fc',
      text: '#0b0f1c',
      textMuted: '#465166',
      border: '#e8ecf6'
    },
    dark: {
      bg: '#05060b',
      bgMuted: '#0f1219',
      text: '#f4f6fb',
      textMuted: '#9aa4bd',
      border: '#1b2135'
    }
  },
  {
    id: 'steel-navy',
    label: 'Steel Navy',
    summary: 'A desaturated blue-gray on gray neutrals for industrial, understated products.',
    family: 'slate',
    neutralFamily: 'gray',
    primary: steelNavy,
    neutral: gray,
    light: {
      bg: '#ffffff',
      bgMuted: '#f9fafb',
      text: '#111827',
      textMuted: '#4b5563',
      border: '#e5e7eb'
    },
    dark: {
      bg: '#030712',
      bgMuted: '#111827',
      text: '#f9fafb',
      textMuted: '#9ca3af',
      border: '#1f2937'
    }
  },
  {
    id: 'sapphire',
    label: 'Sapphire',
    summary: 'A bright royal blue on gray neutrals for vivid, confident interfaces.',
    family: 'blue',
    neutralFamily: 'gray',
    primary: sapphire,
    neutral: gray,
    light: {
      bg: '#ffffff',
      bgMuted: '#f9fafb',
      text: '#111827',
      textMuted: '#4b5563',
      border: '#e5e7eb'
    },
    dark: {
      bg: '#030712',
      bgMuted: '#111827',
      text: '#f9fafb',
      textMuted: '#9ca3af',
      border: '#1f2937'
    }
  }
]

export const typographyPresets: readonly TypographyPreset[] = [
  {
    id: 'public-sans',
    label: 'Public Sans',
    summary: 'One workhorse sans in three weights, sized for application interfaces.',
    displayStack: '"Public Sans", ui-sans-serif, system-ui, sans-serif',
    bodyStack: '"Public Sans", ui-sans-serif, system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    scaleRatio: 1.25,
    baseSizePx: 16,
    lineHeight: 1.6
  },
  {
    id: 'editorial-pair',
    label: 'Editorial pair',
    summary: 'A serif display face over a neutral sans body for storytelling pages.',
    displayStack: 'Fraunces, ui-serif, Georgia, serif',
    bodyStack: '"Public Sans", ui-sans-serif, system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    scaleRatio: 1.333,
    baseSizePx: 17,
    lineHeight: 1.65
  },
  {
    id: 'grotesk-pair',
    label: 'Grotesk pair',
    summary: 'A geometric display face over Inter for dense, technical products.',
    displayStack: '"Space Grotesk", ui-sans-serif, system-ui, sans-serif',
    bodyStack: 'Inter, ui-sans-serif, system-ui, sans-serif',
    monoStack: '"IBM Plex Mono", ui-monospace, monospace',
    scaleRatio: 1.2,
    baseSizePx: 16,
    lineHeight: 1.55
  }
]

export const spacingPresets: readonly SpacingPreset[] = [
  {
    id: 'four-point-airy',
    label: 'Four-point, airy',
    summary: 'A four-pixel base with generous section separation.',
    steps: [4, 8, 12, 16, 24, 32, 48, 64],
    scales: [0.875, 1, 1.125, 1.25],
    sectionSpacePx: 96
  },
  {
    id: 'four-point-comfortable',
    label: 'Four-point, comfortable',
    summary: 'A four-pixel base with an even, balanced rhythm.',
    steps: [4, 8, 12, 16, 20, 24, 32, 48],
    scales: [0.875, 1, 1.125, 1.25],
    sectionSpacePx: 72
  },
  {
    id: 'four-point-dense',
    label: 'Four-point, dense',
    summary: 'A compact four-pixel base for dashboards and data tables.',
    steps: [2, 4, 6, 8, 12, 16, 24, 32],
    scales: [0.875, 1, 1.125, 1.25],
    sectionSpacePx: 48
  }
]

export const densityPresets: readonly DensityPreset[] = [
  {
    id: 'compact',
    label: 'Compact',
    summary: 'Small controls and tight rows for expert, high-frequency interfaces.',
    controlHeightPx: 32,
    compactHeightPx: 28,
    rowHeightPx: 36,
    inlineGapPx: 8,
    fontScale: 0.9375
  },
  {
    id: 'regular',
    label: 'Regular',
    summary: 'Standard controls and rows for everyday business applications.',
    controlHeightPx: 40,
    compactHeightPx: 32,
    rowHeightPx: 44,
    inlineGapPx: 12,
    fontScale: 1
  },
  {
    id: 'relaxed',
    label: 'Relaxed',
    summary: 'Larger controls and airy rows for forms and consumer pages.',
    controlHeightPx: 48,
    compactHeightPx: 40,
    rowHeightPx: 52,
    inlineGapPx: 16,
    fontScale: 1.0625
  }
]

export const radiusPresets: readonly RadiusPreset[] = [
  {
    id: 'sharp',
    label: 'Sharp',
    summary: 'Square corners; precise, technical, and print-like.',
    variants: [
      { sm: '0', md: '0', lg: '0', panel: '0' },
      { sm: '2px', md: '2px', lg: '3px', panel: '4px' },
      { sm: '3px', md: '4px', lg: '6px', panel: '8px' }
    ]
  },
  {
    id: 'soft',
    label: 'Soft',
    summary: 'Gently rounded corners; friendly without looking playful.',
    variants: [
      { sm: '2px', md: '4px', lg: '6px', panel: '8px' },
      { sm: '4px', md: '6px', lg: '8px', panel: '12px' },
      { sm: '6px', md: '8px', lg: '12px', panel: '16px' }
    ]
  },
  {
    id: 'round',
    label: 'Round',
    summary: 'Pronounced rounding; soft, consumer-facing, and modern.',
    variants: [
      { sm: '8px', md: '12px', lg: '16px', panel: '20px' },
      { sm: '12px', md: '16px', lg: '24px', panel: '28px' },
      { sm: '16px', md: '24px', lg: '32px', panel: '40px' }
    ]
  }
]

export const motionPresets: readonly MotionPreset[] = [
  {
    id: 'none',
    label: 'None',
    summary: 'No decorative movement; state changes appear instantly.',
    fastMs: 0,
    normalMs: 0,
    easing: 'linear'
  },
  {
    id: 'subtle',
    label: 'Subtle',
    summary: 'Short, restrained transitions with a standard ease-out curve.',
    fastMs: 120,
    normalMs: 200,
    easing: 'cubic-bezier(0.2, 0, 0, 1)'
  },
  {
    id: 'expressive',
    label: 'Expressive',
    summary: 'Slightly longer transitions with a soft, spring-like curve.',
    fastMs: 160,
    normalMs: 280,
    easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)'
  }
]

export const shellPresets: readonly ShellPreset[] = [
  {
    id: 'centered',
    label: 'Centered column',
    summary: 'A centered 896px content column with inline navigation.',
    containerMaxPx: 896,
    headerHeightPx: 64,
    contentPaddingPx: 24,
    navigation: 'inline'
  },
  {
    id: 'wide',
    label: 'Wide application',
    summary: 'A 1024px application frame with inline navigation and roomier gutters.',
    containerMaxPx: 1024,
    headerHeightPx: 64,
    contentPaddingPx: 32,
    navigation: 'inline'
  },
  {
    id: 'sidebar',
    label: 'Sidebar workspace',
    summary: 'A 1280px workspace with stacked navigation and generous gutters.',
    containerMaxPx: 1280,
    headerHeightPx: 72,
    contentPaddingPx: 40,
    navigation: 'stacked'
  }
]

export const surfacePresets: readonly EffectPreset[] = [
  {
    id: 'flat',
    label: 'Flat',
    summary: 'A plain surface; no pattern or gradient behind the content.'
  },
  {
    id: 'diagonal-soft',
    label: 'Diagonal, soft',
    summary: 'A faint diagonal gradient wash from one corner, strongest in dark mode.'
  },
  {
    id: 'diagonal-bold',
    label: 'Diagonal, bold',
    summary: 'A visible diagonal gradient wash from one corner for a more editorial surface.'
  }
]

export const hoverPresets: readonly EffectPreset[] = [
  {
    id: 'none',
    label: 'None',
    summary: 'No hover response beyond the browser default.'
  },
  {
    id: 'lift',
    label: 'Lift',
    summary: 'Hovered elements rise slightly and gain a soft shadow.'
  },
  {
    id: 'tint',
    label: 'Tint',
    summary: 'Hovered elements pick up a low-alpha wash of the primary colour.'
  }
]

export const pointerPresets: readonly EffectPreset[] = [
  {
    id: 'none',
    label: 'None',
    summary: 'The pointer behaves normally.'
  },
  {
    id: 'spotlight',
    label: 'Spotlight',
    summary: 'A soft radial highlight follows the pointer over opted-in surfaces.'
  }
]

export const entrancePresets: readonly EffectPreset[] = [
  {
    id: 'none',
    label: 'None',
    summary: 'Elements appear immediately.'
  },
  {
    id: 'fade-up',
    label: 'Fade up',
    summary: 'Elements fade in while rising a short distance.'
  },
  {
    id: 'reveal',
    label: 'Reveal',
    summary: 'Elements fade in while scaling slightly from below.'
  }
]

export const navigationPresets: readonly ComponentPreset[] = [
  {
    id: 'none',
    label: 'None',
    summary: 'No navigation component styling; only the universal interaction rules apply.'
  },
  {
    id: 'glass-gradient',
    label: 'Glass gradient',
    summary: 'A translucent bar with a left-to-right gradient, hover lift, and pointer spotlight.'
  }
]

export const presets: PresetCatalog = {
  palette: palettePresets,
  typography: typographyPresets,
  spacing: spacingPresets,
  density: densityPresets,
  radius: radiusPresets,
  motion: motionPresets,
  shell: shellPresets,
  surface: surfacePresets,
  hover: hoverPresets,
  pointer: pointerPresets,
  entrance: entrancePresets,
  navigation: navigationPresets
}

export const PRESET_CATEGORIES: readonly ChoiceCategory[] = [
  'palette',
  'typography',
  'spacing',
  'density',
  'radius',
  'motion',
  'shell'
]

export const EFFECT_CATEGORIES: readonly EffectCategory[] = [
  'surface',
  'hover',
  'pointer',
  'entrance'
]

export const COMPONENT_CATEGORIES: readonly ComponentCategory[] = ['navigation']

export type PresetCategory = ChoiceCategory | EffectCategory | ComponentCategory

export function resolveEffects(contract: { effects?: Effects }): Effects {
  if (!contract.effects) {
    return DEFAULT_EFFECTS
  }
  return {
    surface: contract.effects.surface ?? DEFAULT_EFFECTS.surface,
    hover: contract.effects.hover ?? DEFAULT_EFFECTS.hover,
    pointer: contract.effects.pointer ?? DEFAULT_EFFECTS.pointer,
    entrance: contract.effects.entrance ?? DEFAULT_EFFECTS.entrance
  }
}

export function resolveComponents(contract: { components?: Components }): Components {
  if (!contract.components) {
    return DEFAULT_COMPONENTS
  }
  return {
    navigation: contract.components.navigation ?? DEFAULT_COMPONENTS.navigation
  }
}

export function presetIds(category: PresetCategory): readonly string[] {
  return presets[category].map((preset) => preset.id)
}

export function findPreset<C extends PresetCategory>(
  category: C,
  id: string
): PresetCatalog[C][number] | undefined {
  return presets[category].find((preset) => preset.id === id) as
    | PresetCatalog[C][number]
    | undefined
}

export function stepCount(category: PresetCategory, id: string): number {
  if (category === 'spacing') {
    return findPreset('spacing', id)?.scales.length ?? 0
  }
  if (category === 'radius') {
    return findPreset('radius', id)?.variants.length ?? 0
  }
  return 1
}

export function defaultStep(category: PresetCategory): number {
  return category === 'spacing' || category === 'radius' ? 1 : 0
}
