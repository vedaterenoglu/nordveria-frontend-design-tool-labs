import type { Io } from '../io.js'
import { startServer } from '../server.js'

export interface DesignOptions {
  dir: string
  port?: number
  open: boolean
  json: boolean
  io: Io
}

export async function runDesign(options: DesignOptions): Promise<number> {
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
