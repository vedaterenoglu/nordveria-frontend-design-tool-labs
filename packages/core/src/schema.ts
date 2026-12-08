import { z } from 'zod'

export const SCHEMA_VERSION = 1

export const presetIdSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'preset id must be lowercase kebab-case')

export const choiceSchema = z.strictObject({
  id: presetIdSchema,
  step: z.number().int().min(0).max(8).optional()
})
export type Choice = z.infer<typeof choiceSchema>

const relativePathSchema = z
  .string()
  .min(1)
  .refine(
    (value) => !value.startsWith('/') && !value.split('/').includes('..'),
    'path must be repository-relative and stay inside the project'
  )

export const pathsSchema = z.strictObject({
  generatedCss: relativePathSchema,
  generatedAppConfig: relativePathSchema,
  designDoc: relativePathSchema,
  lockFile: relativePathSchema,
  effectsCss: relativePathSchema.optional(),
  effectsJs: relativePathSchema.optional(),
  componentsCss: relativePathSchema.optional()
})
export type ContractPaths = z.infer<typeof pathsSchema>

export const checksSchema = z.strictObject({
  scanHardcodedColors: z.boolean(),
  scanRawControls: z.boolean(),
  include: z.array(z.string().min(1)).min(1),
  allow: z.array(z.string().min(1))
})
export type ContractChecks = z.infer<typeof checksSchema>

export const choicesSchema = z.strictObject({
  palette: choiceSchema,
  typography: choiceSchema,
  spacing: choiceSchema,
  density: choiceSchema,
  radius: choiceSchema,
  motion: choiceSchema,
  shell: choiceSchema
})
export type Choices = z.infer<typeof choicesSchema>
export type ChoiceCategory = keyof Choices

export const effectsSchema = z.strictObject({
  surface: choiceSchema,
  hover: choiceSchema,
  pointer: choiceSchema,
  entrance: choiceSchema
})
export type Effects = z.infer<typeof effectsSchema>
export type EffectCategory = keyof Effects

export const DEFAULT_EFFECTS: Effects = {
  surface: { id: 'flat' },
  hover: { id: 'none' },
  pointer: { id: 'none' },
  entrance: { id: 'none' }
}

export const componentsSchema = z.strictObject({
  navigation: choiceSchema
})
export type Components = z.infer<typeof componentsSchema>
export type ComponentCategory = keyof Components

export const DEFAULT_COMPONENTS: Components = {
  navigation: { id: 'none' }
}

export const lockSchema = z.strictObject({
  hash: z.string().regex(/^sha256:[0-9a-f]{64}$/, 'lock hash must be sha256:<64 hex characters>'),
  lockedAt: z.string().min(1),
  lockedBy: z.string().min(1)
})
export type Lock = z.infer<typeof lockSchema>

export const contractSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  project: z.strictObject({ name: z.string().min(1) }),
  choices: choicesSchema,
  effects: effectsSchema.optional(),
  components: componentsSchema.optional(),
  paths: pathsSchema,
  checks: checksSchema,
  lock: lockSchema.optional()
})
export type Contract = z.infer<typeof contractSchema>
