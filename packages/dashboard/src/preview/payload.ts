import { generateComponentsCss, generateEffectsCss, toCssVariables } from '@sp-labs/design-adapter-nuxt-ui'
import type { ApplyMessage, PreviewTheme } from '@sp-labs/design-core'
import type { Editor } from '../state/contract'

export function buildApplyMessage(editor: Editor, theme: PreviewTheme): ApplyMessage {
  const variables = toCssVariables(editor.state.contract)
  return {
    v: 1,
    type: 'sp-design:apply',
    contractHash: editor.hash(),
    tokens: variables.tokens,
    darkTokens: variables.darkTokens,
    theme,
    effectsCss: generateEffectsCss(editor.state.contract).content,
    componentsCss: generateComponentsCss(editor.state.contract).content
  }
}
