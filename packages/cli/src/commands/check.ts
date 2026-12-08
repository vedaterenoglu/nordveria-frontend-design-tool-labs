import { DesignContractError, verifyLock } from '@sp-labs/design-core'
import type { Io } from '../io.js'
import { ContractFileError, readContractValidated } from '../config.js'
import { buildReport, printReport, type CheckIssue } from '../report.js'
import { generateArtifacts } from '../artifacts.js'
import { readArtifacts } from '../artifacts.js'
import { scanProject } from '../scan.js'
import { handleContractFileError } from './failure.js'

export interface CheckOptions {
  dir: string
  json: boolean
  io: Io
}

export async function runCheck(options: CheckOptions): Promise<number> {
  let contract
  try {
    contract = await readContractValidated(options.dir)
  } catch (error) {
    if (error instanceof ContractFileError) {
      return handleContractFileError(error, options.io, options.json) ?? 1
    }
    throw error
  }

  const issues: CheckIssue[] = []

  try {
    verifyLock(contract)
  } catch (error) {
    if (error instanceof DesignContractError) {
      issues.push({ code: error.code, path: error.path, message: error.message })
      printReport(buildReport(issues), options.io, options.json)
      return 1
    }
    throw error
  }

  const result = generateArtifacts(contract)
  const contents = await readArtifacts(options.dir, result.files)

  for (const file of result.files) {
    const present = contents[file.path]
    if (present === undefined) {
      issues.push({ code: 'ARTIFACT_DRIFT', path: file.path, message: 'generated file is missing' })
      continue
    }
    if (present.replace(/\r\n/g, '\n') !== file.content) {
      issues.push({
        code: 'ARTIFACT_DRIFT',
        path: file.path,
        message: 'generated file does not match the contract'
      })
    }
  }

  issues.push(...(await scanProject(options.dir, contract.checks)))

  const report = buildReport(issues)
  printReport(report, options.io, options.json)
  return report.ok ? 0 : 1
}
