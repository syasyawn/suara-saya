import { openDB } from 'idb'
import { initialIcons, categories } from '../data/communicationData'
import { database } from './indexedDB'
import { API } from '../context/api'

const legacyName = 'suara-saya-offline-db'
const groups = new Set(categories.map(item => item.name))

function validIcon(icon) {
  return icon && icon.id != null && groups.has(icon.category) &&
    typeof icon.phrase === 'string' && icon.phrase.trim() &&
    typeof icon.image === 'string' && /^([/]images[/]|data:image[/](png|jpeg|webp);base64,)/i.test(icon.image)
}

// The old queue had no verified teacher key. Leave it intact and never
// attribute its rows to whichever teacher happens to sign in next.
export async function restoreBoard() {
  const fallback = { icons:initialIcons, shared:[] }
  try {
    if (!indexedDB.databases || !(await indexedDB.databases()).some(db => db.name === legacyName)) return fallback
    const legacy = await openDB(legacyName)
    let icons, images, audio
    try {
      if (!legacy.objectStoreNames.contains('kv')) return fallback
      ;[icons, images, audio] = await Promise.all(
        ['icons_list','media_cache','audio_cache'].map(key => legacy.get('kv',key)))
    } finally { legacy.close() }
    if (!Array.isArray(icons)) return fallback
    const restored = icons.map(icon => ({...icon, image:images?.[icon.image] || icon.image})).filter(validIcon)
    if (!restored.length) return fallback
    const db = await database()
    for (const {phrase} of restored) {
      const url = audio?.[phrase.toLowerCase()]
      if (typeof url === 'string' && url.startsWith('data:audio/') && !(await db.get('audio',phrase))) {
        try { await db.put('audio', await (await fetch(url)).blob(), phrase) }
        catch { /* Other phrases can still be restored. */ }
      }
    }
    return { icons:restored, shared:[] }
  } catch { return fallback }
}

export async function sharedIcons(signal) {
  const response = await fetch(API + '/api/icons', { cache:'no-store', signal })
  if (!response.ok) throw Error('Shared board unavailable')
  return (await response.json()).filter(validIcon)
}

// Refresh server pictures without undoing edits and removals on this tablet.
export function mergeBoard(board, remote) {
  const previous = new Map(board.shared.map(item => [item.id, item]))
  const current = new Map(board.icons.map(item => [item.id,item]))
  for (const item of remote) {
    const existing = current.get(item.id)
    const original = previous.get(item.id) || initialIcons.find(icon => icon.id === item.id)
    if ((!existing && !previous.has(item.id) && !original) ||
        (existing && original && ['name','phrase','category','image','emoji'].every(k => existing[k] === original[k]))) {
      current.set(item.id, item)
    }
  }
  return { icons:[...current.values()], shared:remote }
}
