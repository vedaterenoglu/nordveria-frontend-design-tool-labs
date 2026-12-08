import type { Io } from './io.js'

export interface CheckIssue {
  code: string
  path: string
  line?: number
  message: string
}

export interface CheckReport {
  ok: boolean
  issues: CheckIssue[]
}

export function buildReport(issues: readonly CheckIssue[]): CheckReport {
  const sorted = [...issues].sort((left, right) => {
    if (left.path !== right.path) {
      return left.path < right.path ? -1 : 1
    }
    if ((left.line ?? 0) !== (right.line ?? 0)) {
      return (left.line ?? 0) - (right.line ?? 0)
    }
    return left.code < right.code ? -1 : left.code > right.code ? 1 : 0
  })
  return { ok: sorted.length === 0, issues: sorted }
}

export function printReport(report: CheckReport, io: Io, json: boolean): void {
  if (json) {
    io.out(JSON.stringify(report, null, 2))
    return
  }
  if (report.ok) {
    io.out('Design contract check passed.')
    return
  }
  for (const issue of report.issues) {
    const location = issue.line === undefined ? issue.path : `${issue.path}:${issue.line}`
    io.err(`${issue.code} ${location} ${issue.message}`)
  }
  io.err(`Design contract check failed with ${report.issues.length} issue(s).`)
}
