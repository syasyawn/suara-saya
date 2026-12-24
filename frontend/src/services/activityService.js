import {API} from '../context/api'
import { database } from './indexedDB'

// Send only a refresh signal. Each report reads its own teacher's records locally.
let channel
function reportChannel() {
  if (typeof BroadcastChannel !== 'function') return
  try { return channel ??= new BroadcastChannel('suara-history-v1') }
  catch { return undefined }
}

export function watchHistory(load) {
  const updates = reportChannel()
  function refresh() {
    if (!document.hidden) load()
  }
  updates?.addEventListener('message',load)
  window.addEventListener('history-updated',load)
  window.addEventListener('focus',refresh)
  document.addEventListener('visibilitychange',refresh)
  return () => {
    updates?.removeEventListener('message',load)
    window.removeEventListener('history-updated',load)
    window.removeEventListener('focus',refresh)
    document.removeEventListener('visibilitychange',refresh)
  }
}

export function historyChanged() {
  window.dispatchEvent(new Event('history-updated'))
  reportChannel()?.postMessage('refresh')
}

const markerKey = owner => 'removed:' + owner
const blocked = (markers,row) =>
  markers.student.has(String(row.studentId)) || markers.icon.has(String(row.iconId))

async function loadMarkers(settings,owner) {
  return (await settings.get(markerKey(owner))) || {student:new Set(),icon:new Set()}
}

export async function removedIcons(owner) {
  const db = await database()
  return (await loadMarkers(db.transaction('settings').store,owner)).icon
}

// Apply deletions and downloaded taps in one transaction. A late response
// cannot recreate a selection that was removed during a network request.
export async function reconcile(owner,removed=[],rows=[]) {
  if (!removed.length && !rows.length) return
  const tx = (await database()).transaction(['settings','activities'],'readwrite')
  const settings = tx.objectStore('settings')
  const log = tx.objectStore('activities')
  const markers = await loadMarkers(settings,owner)
  let changed = false
  for (const {kind,id} of removed) {
    if (markers[kind] && !markers[kind].has(id)) {
      markers[kind].add(id);
      changed = true;
    }
  }
  if (changed) {
    await settings.put(markers,markerKey(owner))
    for (const row of await log.index('teacher').getAll(owner)) {
      if (blocked(markers,row)) await log.delete([owner,row.activityId])
    }
  }
  for (const row of rows) {
    if (!blocked(markers,row)) await log.put({...row,owner,syncStatus:'synced'})
  }
  await tx.done
  if (changed) window.dispatchEvent(new CustomEvent('board-removals',{detail:{owner,icons:markers.icon}}))
  if (changed || rows.length) historyChanged()
}

export async function recordSelection(practice, icon) {
  if (!practice?.student) return
  const {student, sessionId, owner} = practice
  const record = {
    owner, activityId: crypto.randomUUID(), sessionId,
    studentId: String(student.id), studentName: student.name,
    iconId: String(icon.id), phrase: icon.phrase, category: icon.category,
    timestamp: new Date().toISOString(), syncStatus: 'pending'
  }
  const tx = (await database()).transaction(['settings','activities'],'readwrite')
  const markers = await loadMarkers(tx.objectStore('settings'),owner)
  if (blocked(markers,record)) return
  await tx.objectStore('activities').add(record)
  await tx.done
  historyChanged()
  window.dispatchEvent(new Event('queue-changed'))
}

export async function readHistory(owner) {
  const records = await (await database()).getAllFromIndex('activities','teacher',owner)
  return records.sort((a,b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
}

export async function downloadHistory({teacher,token}) {
  const response = await fetch(API + '/api/activities?removed=1', {
    headers: {Authorization: 'Bearer ' + token}, cache:'no-store', signal:AbortSignal.timeout(10000)
  })
  if (!response.ok) throw Error('History unavailable')
  const {rows,removed} = await response.json()
  if (!Array.isArray(rows) || !Array.isArray(removed)) throw Error('Check the server version')
  await reconcile(teacher.owner,removed,rows)
}
