import { promises as fs } from 'node:fs'
import path from 'node:path'
import type { ContractChecks } from '@sp-labs/design-core'

export interface ScanIssue {
  code: 'HARDCODED_COLOR' | 'RAW_CONTROL'
  path: string
  line: number
  message: string
}

const SKIP_DIRECTORIES = new Set([
  'node_modules',
  '.git',
  'dist',
  'coverage',
  '.nuxt',
  '.output',
  '.pnpm-store'
])

const COLOR_PATTERN = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g
const RAW_CONTROL_PATTERN = /<\s*(button|input)\b/gi

export function globToRegExp(pattern: string): RegExp {
  const normalized = pattern.replace(/\\/g, '/')
  let source = '^'
  for (let index = 0; index < normalized.length; index += 1) {
    const character = normalized[index]
    if (character === '*') {
      if (normalized[index + 1] === '*') {
        index += 1
        if (normalized[index + 1] === '/') {
          index += 1
          source += '(?:.*/)?'
        } else {
          source += '.*'
        }
      } else {
        source += '[^/]*'
      }
      continue
    }
    if (character === '?') {
      source += '[^/]'
      continue
    }
    source += (character ?? '').replace(/[.+^${}()|[\]\\]/g, '\\$&')
  }
  return new RegExp(`${source}$`)
}

function matchesAny(relativePath: string, patterns: readonly string[]): boolean {
  return patterns.some((pattern) => globToRegExp(pattern).test(relativePath))
}

async function collectFiles(
  root: string,
  current: string,
  include: readonly RegExp[],
  output: string[]
): Promise<void> {
  const entries = await fs.readdir(current, { withFileTypes: true })
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (SKIP_DIRECTORIES.has(entry.name)) {
        continue
      }
      await collectFiles(root, path.join(current, entry.name), include, output)
      continue
    }
    if (!entry.isFile()) {
      continue
    }
    const absolute = path.join(current, entry.name)
    const relative = path.relative(root, absolute).split(path.sep).join('/')
    if (include.some((pattern) => pattern.test(relative))) {
      output.push(absolute)
    }
  }
}

export async function scanProject(
  projectDir: string,
  checks: ContractChecks
): Promise<ScanIssue[]> {
  if (!checks.scanHardcodedColors && !checks.scanRawControls) {
    return []
  }

  const include = checks.include.map(globToRegExp)
  const files: string[] = []
  await collectFiles(projectDir, projectDir, include, files)

  const issues: ScanIssue[] = []

  for (const absolute of files.sort()) {
    const relative = path.relative(projectDir, absolute).split(path.sep).join('/')
    const content = await fs.readFile(absolute, 'utf8')
    const lines = content.split('\n')

    const inDesignDirectory = relative.startsWith('design/')

    if (checks.scanHardcodedColors && !inDesignDirectory) {
      lines.forEach((line, index) => {
        for (const match of line.matchAll(COLOR_PATTERN)) {
          issues.push({
            code: 'HARDCODED_COLOR',
            path: relative,
            line: index + 1,
            message: `hardcoded color ${match[0]}`
          })
        }
      })
    }

    if (checks.scanRawControls && !matchesAny(relative, checks.allow)) {
      lines.forEach((line, index) => {
        for (const match of line.matchAll(RAW_CONTROL_PATTERN)) {
          issues.push({
            code: 'RAW_CONTROL',
            path: relative,
            line: index + 1,
            message: `raw <${match[1]?.toLowerCase() ?? 'control'}> element; use a Nuxt UI component`
          })
        }
      })
    }
  }

  return issues
}
