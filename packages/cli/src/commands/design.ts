import type { Io } from '../io.js'
import { startServer } from '../server.js'
import { writeJson } from '../config.js'

export interface DesignOptions {
  dir: string
  port?: number
  preview?: string
  open: boolean
  json: boolean
  io: Io
}

export async function recordPreviewUrl(projectDir: string, url: string): Promise<void> {
  await writeJson(`${projectDir}/design/preview.json`, { url })
}

export async function runDesign(options: DesignOptions): Promise<number> {
  if (options.preview) {
    await recordPreviewUrl(options.dir, options.preview)
  }

  const server = await startServer({
    projectDir: options.dir,
    port: options.port,
    open: options.open
  })

  if (options.json) {
    options.io.out(JSON.stringify({ ok: true, url: server.url, port: server.port }))
  } else {
    options.io.out(`Design dashboard: ${server.url}`)
    options.io.out(`Project: ${options.dir}`)
    options.io.out('Press Ctrl+C to stop.')
  }

  await new Promise<void>((resolve) => {
    const stop = (): void => {
      process.off('SIGINT', stop)
      process.off('SIGTERM', stop)
      server.close().then(
        () => resolve(),
        () => resolve()
      )
    }
    process.on('SIGINT', stop)
    process.on('SIGTERM', stop)
  })

  return 0
}
