import { DesignContractError, verifyLock } from '@sp-labs/design-core'
import type { Io } from '../io.js'
import { ContractFileError, readContractValidated, writeJson } from '../config.js'
import { buildReport, printReport, type CheckIssue } from '../report.js'
import {
  createLockManifest,
  generateArtifacts,
  readArtifacts,
  writeArtifacts
} from '../artifacts.js'
import { handleContractFileError } from './failure.js'

export interface BuildOptions {
  dir: string
  check: boolean
  json: boolean
  io: Io
}

export async function runBuild(options: BuildOptions): Promise<number> {
  let contract
  try {
    contract = await readContractValidated(options.dir)
  } catch (error) {
    if (error instanceof ContractFileError) {
      return handleContractFileError(error, options.io, options.json) ?? 1
    }
    throw error
  }

  try {
    verifyLock(contract)
  } catch (error) {
    if (error instanceof DesignContractError) {
      const issue: CheckIssue = { code: error.code, path: error.path, message: error.message }
      printReport(buildReport([issue]), options.io, options.json)
      return 1
    }
    throw error
  }

  const result = generateArtifacts(contract)

  if (options.check) {
    const contents = await readArtifacts(options.dir, result.files)
    const issues: CheckIssue[] = []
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
    const report = buildReport(issues)
    printReport(report, options.io, options.json)
    return report.ok ? 0 : 1
  }

  const written = await writeArtifacts(options.dir, result.files)
  await writeJson(
    `${options.dir}/${contract.paths.lockFile}`,
    createLockManifest(result.contractHash, result.artifactHashes)
  )

  if (options.json) {
    options.io.out(
      JSON.stringify({ ok: true, contractHash: result.contractHash, files: written }, null, 2)
    )
  } else {
    for (const file of written) {
      options.io.out(`Wrote ${file}`)
    }
  }
  return 0
}
