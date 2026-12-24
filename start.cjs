// Local development and offline testing. Run "node start.cjs" in the project root.
const fs = require('node:fs')
const path = require('node:path')
const { randomBytes } = require('node:crypto')
const { createInterface } = require('node:readline/promises')
const { Writable } = require('node:stream')
const { execFileSync } = require('node:child_process')
const api = path.join(__dirname, 'backend')
const file = path.join(api, '.env')
const local = 'postgresql://suara_user:'
const target = '@localhost:5432/suara_saya'

function npm(dir, args) {
  // Only predefined npm commands are used, never user input.
  const windows = process.platform === 'win32'
  execFileSync(windows ? 'cmd.exe' : 'npm', windows ? ['/d','/c','npm.cmd', ...args] : args,
    { cwd: path.join(__dirname, dir), stdio: 'inherit' })
}

async function password() {
  if (!process.stdin.isTTY) throw Error('Run from a VS Code terminal.')
  const output = new Writable({write(chunk, encoding, done) { done() }})
  const reader = createInterface({input: process.stdin, output, terminal: true})
  reader.on('SIGINT', () => process.exit(130))
  process.stdout.write('Enter the PostgreSQL password for suara_user (hidden): ')
  try {
    const value = await reader.question('')
    if (!value) throw Error('Password cannot be empty.')
    return value
  } finally {
    reader.close()
    process.stdout.write('\n')
  }
}

async function database() {
  const { Client } = require('./backend/node_modules/pg')
  const dotenv = require('./backend/node_modules/dotenv')
  const fresh = !fs.existsSync(file)
  if (fresh) {
    execFileSync('git', ['check-ignore', '-q', 'backend/.env'], { cwd: __dirname })
  }
  const config = fresh ? {
    DATABASE_URL: local + encodeURIComponent(await password()) + target,
    AUTH_TOKEN_SECRET: randomBytes(32).toString('hex'),
    PIN_RESET_CODE: randomBytes(16).toString('hex'),
    PORT: '3001'
  } : dotenv.parse(fs.readFileSync(file))
  const url = new URL(config.DATABASE_URL)
  if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
      !['localhost', '127.0.0.1'].includes(url.hostname) || url.username !== 'suara_user' ||
      url.pathname !== '/suara_saya' || (url.port && url.port !== '5432') || url.search ||
      !config.AUTH_TOKEN_SECRET ||
      (config.PORT && config.PORT !== '3001')) {
    throw Error('Check backend/.env. This launcher expects local suara_saya, user suara_user and app port 3001. File unchanged.')
  }
  const db = new Client({connectionString: config.DATABASE_URL, connectionTimeoutMillis: 6000})
  try {
    await db.connect()
    const { rows: [info] } = await db.query('SELECT current_database() AS db, current_user AS who')
    if (info.db !== 'suara_saya' || info.who !== 'suara_user') throw Error('Unexpected database.')
    await db.query(fs.readFileSync(path.join(api,'schema.sql'), 'utf8'))
    await db.query('SELECT teacher_id, history_key, email, school FROM teachers LIMIT 0')
    await db.query('SELECT activity_id, session_id, occurred_at FROM activities LIMIT 0')
  } finally { await db.end() }
  if (fresh) {
    const settings = Object.entries(config).map(([k,v]) => k + '=' + v).join('\n') + '\n'
    fs.writeFileSync(file, settings, { flag:'wx', mode:0o600 })
    console.log('Private backend/.env created. Keep the administrator PIN_RESET_CODE private.')
  } else if (config.PIN_RESET_CODE === undefined) {
    // A previously shared signup code must never be reused for recovery.
    execFileSync('git', ['check-ignore', '-q', 'backend/.env'], { cwd: __dirname })
    config.PIN_RESET_CODE = randomBytes(16).toString('hex')
    fs.appendFileSync(file, '\nPIN_RESET_CODE=' + config.PIN_RESET_CODE + '\n')
    console.log('Added a private administrator PIN_RESET_CODE to backend/.env.')
  }
  Object.assign(process.env, config, { PORT:'3001', SUARA_LOCAL_BOARD:'1' })
  console.log('PostgreSQL connected. Teacher and activity tables ready.')
}

async function main() {
  if (!process.argv.includes('--serve')) {
    for (const dir of ['backend','frontend']) {
      if (process.argv.includes('--setup') || !fs.existsSync(path.join(__dirname,dir,'node_modules','.package-lock.json'))) {
        npm(dir, ['ci','--no-fund'])
      }
    }
    if (process.argv.includes('--setup')) npm('frontend',['run','lint'])
    npm('frontend',['run','build'])
  }
  await database()
  if (process.argv.includes('--setup')) return
  process.chdir(api)
  require('./backend/server.js')
}
main().catch(error => {
  if (error.code === '28P01') console.error('Wrong PostgreSQL password for suara_user.')
  else if (error.code === 'ECONNREFUSED') console.error('Start the PostgreSQL service on port 5432.')
  else console.error('Setup stopped.', error.code === 'ERR_INVALID_URL' ? 'Check DATABASE_URL in backend/.env.' : error.message)
  process.exitCode = 1
})
