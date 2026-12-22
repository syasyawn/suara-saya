import {API} from '../context/api'
import { database } from './indexedDB'

export function historyChanged() {
  window.dispatchEvent(new Event('history-updated'))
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
  await (await database()).add('activities', record)
  historyChanged()
  window.dispatchEvent(new Event('queue-changed'))
}

export async function readHistory(owner) {
  const records = await (await database()).getAllFromIndex('activities','teacher',owner)
  return records.sort((a,b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
}

export async function downloadHistory({teacher,token}) {
  const response = await fetch(API + '/api/activities', {
    headers: {Authorization: 'Bearer ' + token}, cache:'no-store', signal:AbortSignal.timeout(10000)
  })
  if (!response.ok) throw Error('History unavailable')
  const rows = await response.json()
  const tx = (await database()).transaction('activities','readwrite')
  for (const row of rows) tx.store.put({...row, owner:teacher.owner, syncStatus:'synced'})
  await tx.done
  historyChanged()
}
