import type { Io } from './io.js'
import { VERSION } from './version.js'
import { resolveProjectDir } from './config.js'
import { runInit } from './commands/init.js'
import { runLock } from './commands/lock.js'
import { runBuild } from './commands/build.js'
import { runCheck } from './commands/check.js'
import { runDesign } from './commands/design.js'

export interface CliOptions {
  dir?: string
  json: boolean
  help: boolean
  version: boolean
  force: boolean
  yes: boolean
  check: boolean
  name?: string
  by?: string
  port?: number
  preview?: string
  open: boolean
}

export interface ParseResult {
  command?: string
  options: CliOptions
  error?: string
}

export interface RunContext {
  stdinIsTty?: boolean
}

export function usage(): string {
  return [
    'Usage: sp-design <command> [options]',
    '',
    'Commands:',
    '  init      Create design/contract.json with the default choices',
    '  design    Serve the visual dashboard on 127.0.0.1:4317',
    '  lock      Lock the current choices into the contract',
    '  build     Generate the artifacts from the locked contract',
    '  check     Verify the schema, the lock, the artifacts, and optional scans',
    '',
    'Options:',
    '  --dir <path>     Project directory (default: current directory)',
    '  --json           Print machine-readable JSON',
    '  --force          Overwrite an existing contract (init)',
    '  --yes            Confirm locking without a prompt (lock)',
    '  --by <name>      Lock author (lock)',
    '  --check          Verify instead of writing (build)',
    '  --port <number>  Dashboard port (design)',
    '  --preview <url>  Record the project preview URL (design)',
    '  --no-open        Do not open the browser (design)',
    '  --help           Show this help',
    '  --version        Print the version',
    '',
    'Exit codes: 0 success, 1 contract/check failure, 2 usage error.'
  ].join('\n')
}

function parsePort(raw: string): number | undefined {
  if (!/^\d+$/.test(raw)) {
    return undefined
  }
  const value = Number(raw)
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    return undefined
  }
  return value
}

export function parseArgs(argv: readonly string[]): ParseResult {
  const options: CliOptions = {
    json: false,
    help: false,
    version: false,
    force: false,
    yes: false,
    check: false,
    open: true
  }
  let command: string | undefined

  const fail = (error: string): ParseResult => ({ command, options, error })

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (argument === undefined) {
      continue
    }

    if (!argument.startsWith('-')) {
      if (command !== undefined) {
        return fail(`Unexpected argument "${argument}"`)
      }
      command = argument
      continue
    }

    const equals = argument.indexOf('=')
    const flag = equals === -1 ? argument : argument.slice(0, equals)
    const inline = equals === -1 ? undefined : argument.slice(equals + 1)

    const takeValue = (): string | undefined => {
      if (inline !== undefined) {
        return inline
      }
      const next = argv[index + 1]
      if (next === undefined || next.startsWith('-')) {
        return undefined
      }
      index += 1
      return next
    }

    switch (flag) {
      case '--dir': {
        const value = takeValue()
        if (!value) {
          return fail('--dir requires a path')
        }
        options.dir = value
        break
      }
      case '--name': {
        const value = takeValue()
        if (!value) {
          return fail('--name requires a value')
        }
        options.name = value
        break
      }
      case '--by': {
        const value = takeValue()
        if (!value) {
          return fail('--by requires a value')
        }
        options.by = value
        break
      }
      case '--port': {
        const value = takeValue()
        const port = value === undefined ? undefined : parsePort(value)
        if (port === undefined) {
          return fail('--port requires an integer between 1 and 65535')
        }
        options.port = port
        break
      }
      case '--preview': {
        const value = takeValue()
        if (!value) {
          return fail('--preview requires a URL')
        }
        let parsed: URL
        try {
          parsed = new URL(value)
        } catch {
          return fail('--preview requires an absolute http(s) URL')
        }
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          return fail('--preview requires an http or https URL')
        }
        options.preview = parsed.toString()
        break
      }
      case '--json':
      case '--help':
      case '--version':
      case '--force':
      case '--yes':
      case '--check': {
        if (inline !== undefined) {
          return fail(`${flag} does not take a value`)
        }
        if (flag === '--json') options.json = true
        if (flag === '--help') options.help = true
        if (flag === '--version') options.version = true
        if (flag === '--force') options.force = true
        if (flag === '--yes') options.yes = true
        if (flag === '--check') options.check = true
        break
      }
      case '--no-open':
        if (inline !== undefined) {
          return fail('--no-open does not take a value')
        }
        options.open = false
        break
      case '-h':
        options.help = true
        break
      case '-v':
        options.version = true
        break
      case '-y':
        options.yes = true
        break
      default:
        return fail(`Unknown option "${flag}"`)
    }
  }

  return { command, options }
}

export async function runCli(
  argv: readonly string[],
  io: Io,
  context: RunContext = {}
): Promise<number> {
  const parsed = parseArgs(argv)

  if (parsed.error) {
    io.err(parsed.error)
    io.err('')
    io.err(usage())
    return 2
  }

  const options = parsed.options

  if (options.version) {
    io.out(VERSION)
    return 0
  }
  if (options.help) {
    io.out(usage())
    return 0
  }
  if (parsed.command === undefined) {
    io.out(usage())
    return 0
  }

  const dir = resolveProjectDir(options.dir)

  switch (parsed.command) {
    case 'init':
      return runInit({
        dir,
        name: options.name,
        force: options.force,
        json: options.json,
        io
      })
    case 'design':
      return runDesign({
        dir,
        port: options.port,
        preview: options.preview,
        open: options.open,
        json: options.json,
        io
      })
    case 'lock':
      return runLock({
        dir,
        yes: options.yes,
        by: options.by,
        json: options.json,
        io,
        stdinIsTty: context.stdinIsTty ?? Boolean(process.stdin.isTTY)
      })
    case 'build':
      return runBuild({
        dir,
        check: options.check,
        json: options.json,
        io
      })
    case 'check':
      return runCheck({ dir, json: options.json, io })
    default:
      io.err(`Unknown command "${parsed.command}".`)
      io.err('')
      io.err(usage())
      return 2
  }
}
