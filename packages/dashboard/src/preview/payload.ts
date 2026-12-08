import { generateComponentsCss, generateEffectsCss, toCssVariables } from '@sp-labs/design-adapter-nuxt-ui'
import type { ApplyMessage, PreviewTheme } from '@sp-labs/design-core'
import type { Contract } from '@sp-labs/design-core'

export function buildApplyMessage(
  contract: Contract,
  contractHash: string,
  theme: PreviewTheme
): ApplyMessage {
  const variables = toCssVariables(contract)
  return {
    v: 1,
    type: 'sp-design:apply',
    contractHash,
    tokens: variables.tokens,
    darkTokens: variables.darkTokens,
    theme,
    effectsCss: generateEffectsCss(contract).content,
    componentsCss: generateComponentsCss(contract).content
  }
}
