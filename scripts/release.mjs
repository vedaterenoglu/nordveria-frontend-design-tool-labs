#!/usr/bin/env node
/**
 * Release helper for the design-contract monorepo.
 *
 *   pnpm release:dry    preflight, planned versions, and the full gate
 *   pnpm release        version, commit, tag, push, watch the release workflow
 *   pnpm release:verify check the last tag's workflow, npm versions, and staging
 *
 * Publishing stays in GitHub Actions (tag-triggered) so npm provenance is
 * produced by GitHub's OIDC identity; no npm token is read from this repo.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = new Set(process.argv.slice(2))
const dryRun = args.has('--dry-run')
const verifyOnly = args.has('--verify')
const assumeYes = args.has('--yes')
const skipValidate = args.has('--skip-validate')

function log(message) {
  process.stdout.write(`${message}\n`)
}

function fail(message) {
  process.stderr.write(`\n✖ ${message}\n`)
  process.exit(1)
}

function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, {
    cwd: root,
    stdio: options.capture ? 'pipe' : 'inherit',
    encoding: 'utf8'
  })
  if (result.status !== 0) {
    if (options.capture) {
      process.stderr.write(result.stderr ?? '')
    }
    fail(`${command} ${commandArgs.join(' ')} failed with exit code ${result.status}`)
  }
  return (result.stdout ?? '').trim()
}

function capture(command, commandArgs) {
  return run(command, commandArgs, { capture: true })
}

function git(...commandArgs) {
  return capture('git', commandArgs)
}

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'))
}

function pendingChangesets() {
  const directory = path.join(root, '.changeset')
  if (!existsSync(directory)) {
    return []
  }
  return readdirSync(directory).filter((name) => name.endsWith('.md') && name !== 'README.md')
}

function publicPackages() {
  const packagesDirectory = path.join(root, 'packages')
  return readdirSync(packagesDirectory)
    .map((name) => readJson(path.join(packagesDirectory, name, 'package.json')))
    .filter((manifest) => manifest.private !== true)
    .map((manifest) => ({ name: manifest.name, version: manifest.version }))
}

function compareVersions(a, b) {
  const left = a.split('.').map((part) => Number(part) || 0)
  const right = b.split('.').map((part) => Number(part) || 0)
  for (let index = 0; index < 3; index += 1) {
    if ((left[index] ?? 0) !== (right[index] ?? 0)) {
      return (left[index] ?? 0) - (right[index] ?? 0)
    }
  }
  return 0
}

function highestVersion(packages) {
  return packages.map((entry) => entry.version).sort(compareVersions).at(-1) ?? '0.0.0'
}

function tagExists(tag) {
  const local = spawnSync('git', ['rev-parse', '-q', '--verify', `refs/tags/${tag}`], {
    cwd: root,
    encoding: 'utf8'
  })
  if (local.status === 0) {
    return 'local'
  }
  const remote = spawnSync('git', ['ls-remote', '--tags', 'origin', tag], {
    cwd: root,
    encoding: 'utf8'
  })
  if (remote.status === 0 && remote.stdout.trim().length > 0) {
    return 'remote'
  }
  return null
}

async function confirm(question) {
  if (assumeYes) {
    log(`${question} yes (--yes)`)
    return
  }
  const rl = createInterface({ input: stdin, output: stdout })
  try {
    const answer = (await rl.question(`${question} [y/N] `)).trim().toLowerCase()
    if (answer !== 'y' && answer !== 'yes') {
      fail('Release cancelled.')
    }
  } finally {
    rl.close()
  }
}

function preflight({ fetchFirst = true, requireChangeset = true } = {}) {
  log('\n== Preflight ==')
  const status = git('status', '--porcelain')
  if (status.length > 0) {
    fail('Working tree is not clean. Commit or stash changes first.\n' + status)
  }
  const branch = git('rev-parse', '--abbrev-ref', 'HEAD')
  if (branch !== 'main') {
    fail(`Release must run from main (currently ${branch}).`)
  }
  if (fetchFirst) {
    run('git', ['fetch', 'origin'])
  }
  const head = git('rev-parse', 'HEAD')
  const remote = git('rev-parse', 'origin/main')
  if (head !== remote) {
    fail('Local main is not identical to origin/main. Pull or push first.')
  }
  const changesets = pendingChangesets()
  if (requireChangeset && changesets.length === 0) {
    fail('No pending changeset. Run "pnpm changeset" and commit it first.')
  }
  log(`branch main at ${head.slice(0, 12)}, clean`)
  if (changesets.length > 0) {
    log(`pending changesets: ${changesets.join(', ')}`)
  }
  return changesets
}

function printPlan(tag) {
  log('\n== Plan ==')
  run('pnpm', ['exec', 'changeset', 'status', '--verbose'])
  log(`\nNext tag: ${tag}`)
  log('Steps: validate:all → version-packages → commit → tag → push main + tag → watch Release workflow')
}

async function watchRelease(commit, tag) {
  if (!commandAvailable('gh')) {
    log('\nGitHub CLI not found; open the Actions tab to watch the Release workflow.')
    return
  }
  log('\n== Watching the Release workflow ==')
  let runId = null
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const raw = capture('gh', [
      'run',
      'list',
      '--workflow',
      'release.yml',
      '--limit',
      '10',
      '--json',
      'databaseId,headSha,status,conclusion'
    ])
    const runs = JSON.parse(raw)
    const match = runs.find((candidate) => candidate.headSha === commit)
    if (match) {
      runId = match.databaseId
      break
    }
    await new Promise((resolve) => setTimeout(resolve, 3000))
  }
  if (!runId) {
    log('Release workflow did not appear yet. Check the Actions tab.')
    return
  }
  const result = spawnSync('gh', ['run', 'watch', String(runId), '--exit-status', '--interval', '15'], {
    cwd: root,
    stdio: 'inherit'
  })
  if (result.status !== 0) {
    log(`\nRelease workflow ${runId} did not succeed. Inspect it with:`)
    log(`  gh run view ${runId} --log-failed`)
    process.exitCode = 1
    return
  }
  verifyRegistry(tag)
}

function commandAvailable(command) {
  const result = spawnSync(command, ['--version'], { stdio: 'ignore' })
  return result.status === 0
}

async function readLatestVersion(name) {
  const response = await fetch(
    `https://registry.npmjs.org/${encodeURIComponent(name)}/latest?ts=${Date.now()}`
  )
  if (!response.ok) {
    return null
  }
  const payload = await response.json()
  return payload.version
}

async function verifyRegistry(tag) {
  const packages = publicPackages()
  log('\n== npm verification ==')
  const mismatched = []
  let staged = false
  for (const entry of packages) {
    let version = await readLatestVersion(entry.name)
    // The registry can serve stale metadata for a short time after a publish.
    for (let attempt = 0; attempt < 12 && version !== entry.version; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 10000))
      version = await readLatestVersion(entry.name)
    }
    const marker = version === entry.version ? '✓' : '✖'
    log(`${marker} ${entry.name}: ${version ?? 'not found'} (expected ${entry.version})`)
    if (version === '0.0.0-stage') {
      staged = true
    }
    if (version !== entry.version && version !== '0.0.0-stage') {
      mismatched.push(entry.name)
    }
  }
  if (staged) {
    log('\nOne or more packages are staged and need a human approval with 2FA:')
    log('  https://www.npmjs.com/org/sp-labs')
    log('After approval, verify with: pnpm release:verify')
    process.exitCode = 1
    return
  }
  if (mismatched.length > 0) {
    log('\nThe registry still shows older versions for: ' + mismatched.join(', '))
    log('The publish may still be propagating. Re-run: pnpm release:verify')
    process.exitCode = 1
    return
  }
  log(`\nRelease ${tag} is published.`)
}

function tagForCurrentVersions() {
  const tag = `v${highestVersion(publicPackages())}`
  const existing = tagExists(tag)
  if (existing) {
    fail(`Tag ${tag} already exists (${existing}).`)
  }
  return tag
}

function plannedTag() {
  const directory = mkdtempSync(path.join(tmpdir(), 'sp-release-'))
  const file = path.join(directory, 'changeset-status.json')
  run('pnpm', ['exec', 'changeset', 'status', '--output', file])
  const status = JSON.parse(readFileSync(file, 'utf8'))
  const versions = (status.releases ?? []).map((release) => release.newVersion).filter(Boolean)
  if (versions.length === 0) {
    fail('Could not determine the planned version from changeset status.')
  }
  const tag = `v${versions.sort(compareVersions).at(-1)}`
  const existing = tagExists(tag)
  if (existing) {
    fail(`Tag ${tag} already exists (${existing}).`)
  }
  return tag
}

async function main() {
  if (args.has('--help')) {
    log('Usage: node scripts/release.mjs [--dry-run] [--verify] [--yes] [--skip-validate]')
    return
  }

  if (verifyOnly) {
    const tag = capture('git', ['describe', '--tags', '--abbrev=0']).trim()
    if (!tag) {
      fail('No release tag found.')
    }
    const commit = capture('git', ['rev-list', '-n', '1', tag])
    log(`Verifying ${tag} (${commit.slice(0, 12)})`)
    await verifyRegistry(tag)
    return
  }

  const changesets = preflight()
  const nextTag = plannedTag()
  printPlan(nextTag)

  if (dryRun) {
    if (!skipValidate) {
      log('\n== validate:all ==')
      run('pnpm', ['validate:all'])
    }
    log('\nDry run complete. No files changed.')
    return
  }

  await confirm('Run the full gate and release?')

  log('\n== validate:all ==')
  run('pnpm', ['validate:all'])

  log('\n== version packages ==')
  run('pnpm', ['version-packages'])
  const versions = publicPackages()
  const tag = tagForCurrentVersions()
  const staged = git('status', '--porcelain')
  if (staged.length === 0) {
    fail('Versioning produced no changes. Nothing to release.')
  }
  log(tag + ' versions:')
  for (const entry of versions) {
    log(`  ${entry.name} ${entry.version}`)
  }

  await confirm(`Commit and push ${tag}?`)

  log('\n== commit and tag ==')
  run('git', ['add', '-A'])
  run('git', ['commit', '-m', `Release ${tag}`])
  run('git', ['tag', '-a', tag, '-m', tag])
  const commit = git('rev-parse', 'HEAD')

  log('\n== push ==')
  run('git', ['push', 'origin', 'main'])
  run('git', ['push', 'origin', tag])
  log(`pushed main and ${tag}`)
  log(`release commit ${commit.slice(0, 12)}`)
  log(`package changes: ${changesets.length} changeset(s)`)

  await watchRelease(commit, tag)
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error))
})
