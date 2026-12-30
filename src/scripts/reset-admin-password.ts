import fs from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error('Run this command in an interactive terminal.')
  }

  if (fs.existsSync('.env.local')) process.loadEnvFile('.env.local')
  if (fs.existsSync('.env')) process.loadEnvFile('.env')

  const email = (process.argv[2] || 'admin@sankaracollege.edu.in').trim().toLowerCase()
  const { getPayload } = await import('payload')
  const { default: config } = await import('../payload.config')
  const payload = await getPayload({ config })
  const users = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    depth: 0,
  })
  const user = users.docs[0]
  if (!user || user.role !== 'admin') throw new Error('Administrator account not found.')

  // Keep password input out of the terminal output.
  const muted = new Writable({ write(_chunk, _encoding, callback) { callback() } })
  const terminal = createInterface({ input: process.stdin, output: muted, terminal: true })
  try {
    process.stdout.write(`New password for ${email} (12+ characters): `)
    const password = await terminal.question('')
    process.stdout.write('\nConfirm password: ')
    const confirmation = await terminal.question('')
    process.stdout.write('\n')
    if (password.length < 12) throw new Error('Use at least 12 characters.')
    if (password !== confirmation) throw new Error('Passwords do not match.')
    await payload.update({
      collection: 'users',
      id: user.id,
      data: { password, loginAttempts: 0, lockUntil: null },
    })
    console.log('Administrator password updated.')
  } finally {
    terminal.close()
  }
}

main().then(() => process.exit(0)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Password reset failed.')
  process.exit(1)
})
