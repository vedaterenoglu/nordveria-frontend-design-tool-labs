import type { Contract, Adapter, GeneratedFile } from '@sp-labs/design-core'
import { generateCss } from './css.js'
import { generateAppConfig } from './app-config.js'
import { generateDesignDoc } from './design-md.js'
import { generateComponentsCss } from './components.js'
import { generateEffectsCss, generateEffectsJs } from './effects.js'

export { generateCss, toCssVariables } from './css.js'
export type { DesignVariables } from './css.js'
export { generateAppConfig } from './app-config.js'
export { generateEffectsCss, generateEffectsJs } from './effects.js'
export { generateComponentsCss } from './components.js'
export { generateDesignDoc } from './design-md.js'
export { resolveDesign } from './token-map.js'
export type { ResolvedDesign, ResolvedSpacing } from './token-map.js'
export { isVerifiedUiVariable, VERIFIED_EXACT_VARIABLES } from './token-map.js'

export const nuxtUiAdapter: Adapter = {
  id: 'nuxt-ui',
  generateCss: (contract: Contract): GeneratedFile => generateCss(contract),
  generateAppConfig: (contract: Contract): GeneratedFile => generateAppConfig(contract),
  generateDesignDoc: (contract: Contract): GeneratedFile => generateDesignDoc(contract),
  generateEffectsCss: (contract: Contract): GeneratedFile => generateEffectsCss(contract),
  generateEffectsJs: (contract: Contract): GeneratedFile | undefined => generateEffectsJs(contract),
  generateComponentsCss: (contract: Contract): GeneratedFile => generateComponentsCss(contract)
}
