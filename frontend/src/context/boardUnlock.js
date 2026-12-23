// Only keep a PIN-encrypted copy of the current session in this page's memory.
// Do not put the dashboard token, PIN or verifier in browser storage.
let grant
const encoder = new TextEncoder()
async function keyFor(pin,salt) {
  const base = await crypto.subtle.importKey('raw',encoder.encode(pin),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey(
    {name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},base,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}

export function forgetUnlock() { grant = undefined }

export async function prepareUnlock(data,pin) {
  forgetUnlock()
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await keyFor(pin,salt)
  const encrypted = await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(data)))
  grant = {salt,iv,encrypted,remaining:3,until:data.until}
}

export async function unlockBoard(name,pin) {
  const current = grant
  const expired = 'Sign in online first. Keep this tab open during practice.'
  if (!current || Date.now() >= current.until) throw Error(expired)
  if (current.remaining <= 0) throw Error('Reconnect and sign in online.')
  current.remaining--
  let data
  try {
    const key = await keyFor(pin,current.salt)
    const bytes = await crypto.subtle.decrypt({name:'AES-GCM',iv:current.iv},key,current.encrypted)
    data = JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    if (!current.remaining && grant === current) forgetUnlock()
    throw Error(current.remaining ? 'Incorrect PIN. Attempts left: '+current.remaining :
      'Offline unlock locked. Reconnect to sign in.')
  }
  if (grant !== current || Date.now() >= current.until ||
      data.teacher.teacherName !== name) throw Error(expired)
  current.remaining = 3
  return data
}
