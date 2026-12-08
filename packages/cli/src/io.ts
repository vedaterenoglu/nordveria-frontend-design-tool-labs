export interface Io {
  out(line: string): void
  err(line: string): void
}

export function createIo(): Io {
  return {
    out: (line: string) => process.stdout.write(`${line}\n`),
    err: (line: string) => process.stderr.write(`${line}\n`)
  }
}

export interface Capture {
  io: Io
  stdout: string[]
  stderr: string[]
}

export function createCapture(): Capture {
  const stdout: string[] = []
  const stderr: string[] = []
  return {
    stdout,
    stderr,
    io: {
      out: (line: string) => stdout.push(line),
      err: (line: string) => stderr.push(line)
    }
  }
}
