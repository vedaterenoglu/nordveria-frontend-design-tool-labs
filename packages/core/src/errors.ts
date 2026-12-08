export type DesignIssueCode =
  | 'SCHEMA_INVALID'
  | 'PRESET_UNKNOWN'
  | 'PRESET_STEP_UNSUPPORTED'
  | 'PRESET_STEP_OUT_OF_RANGE'
  | 'CONTRACT_NOT_LOCKED'
  | 'LOCK_HASH_MISMATCH'
  | 'ARTIFACT_DRIFT'

export interface DesignIssue {
  code: DesignIssueCode
  path: string
  message: string
}

export type FatalCode = 'CONTRACT_NOT_LOCKED' | 'LOCK_HASH_MISMATCH' | 'ARTIFACT_DRIFT'

export class DesignContractError extends Error {
  readonly code: FatalCode
  readonly path: string

  constructor(code: FatalCode, path: string, message: string) {
    super(message)
    this.name = 'DesignContractError'
    this.code = code
    this.path = path
  }
}
