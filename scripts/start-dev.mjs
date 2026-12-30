import { createServer } from 'node:net'
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const port = 3000

function checkPort() {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', (error) => {
      if (error.code === 'EADDRINUSE') resolve(false)
      else reject(error)
    })
    server.listen(port, () => server.close(() => resolve(true)))
  })
}

async function main() {
  if (!(await checkPort())) {
    let isWebsite = false
    try {
      const response = await fetch(`http://127.0.0.1:${port}/portal-api/health`, {
        signal: AbortSignal.timeout(15000),
      })
      const body = await response.json()
      isWebsite = response.ok && body.app === 'sankara-college-website'
    } catch {
      // An unrelated service may be using the port.
    }
    if (isWebsite) {
      console.log(`Website is already running at http://localhost:${port}`)
      return
    }
    console.error(`Port ${port} is in use by another service. Stop it before starting the website.`)
    process.exitCode = 1
    return
  }

  const child = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'dev', '--port', String(port)], {
    stdio: 'inherit',
    env: { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} --no-deprecation`.trim() },
  })
  child.once('error', (error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  child.once('exit', (code, signal) => {
    process.exitCode = code ?? (signal ? 1 : 0)
  })
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
