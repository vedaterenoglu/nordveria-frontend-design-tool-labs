#!/usr/bin/env node
import { createIo } from './io.js'
import { runCli } from './cli.js'

const exitCode = await runCli(process.argv.slice(2), createIo())
process.exitCode = exitCode
