import type { Io } from '../io.js'
import { ContractFileError } from '../config.js'
import { buildReport, printReport, type CheckIssue } from '../report.js'

export function handleContractFileError(error: unknown, io: Io, json: boolean): number | undefined {
  if (!(error instanceof ContractFileError)) {
    return undefined
  }
  if (error.failure.kind === 'missing') {
    io.err(error.failure.message)
    return 2
  }
  const issues: CheckIssue[] = (error.failure.issues ?? [
    { code: 'SCHEMA_INVALID', path: 'contract', message: error.failure.message }
  ]).map((issue) => ({ code: issue.code, path: issue.path, message: issue.message }))
  printReport(buildReport(issues), io, json)
  return 1
}
