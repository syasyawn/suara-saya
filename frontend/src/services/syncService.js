import { database } from './indexedDB'
import { historyChanged, reconcile } from './activityService'
import { API } from '../context/api'

// A pending row is the queue entry. Keep the original ID through every retry.
export async function flushQueue(owner, uploadToken, signal) {
  if (!navigator.onLine) return 'Offline · saved on this device'
  const db = await database()
  const rows = await db.getAllFromIndex('activities','queue',[owner,'pending'])
  let rejected = false
  for (const row of rows) {
    if (signal.aborted) return
    const response = await fetch(API + '/api/activities', {
      method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer ' + uploadToken},
      body:JSON.stringify(row), signal:AbortSignal.any([signal, AbortSignal.timeout(10000)])
    })
    if (response.status === 401 || response.status === 403) return 'Sign in again to sync'
    if (response.status === 410) {
      const {removed} = await response.json()
      if (!removed?.length) throw Error('Deletion not confirmed')
      await reconcile(owner,removed)
      continue
    }
    if (response.status === 400 || response.status === 413) { rejected = true; continue }
    if (!response.ok || (await response.json()).activityId !== row.activityId) throw Error('Missing acknowledgement')
    // An earlier deletion may have removed the row while this upload was in flight.
    const tx = db.transaction('activities','readwrite')
    const pending = await tx.store.get([owner,row.activityId])
    if (pending) await tx.store.put({...pending,syncStatus:'synced'})
    await tx.done
    historyChanged()
  }
  return rejected ? 'Some records need review' : 'Up to date'
}

export function watchQueue(owner, uploadToken, notify) {
  const controller = new AbortController()
  let busy = false
  let again = false
  async function run() {
    if (busy) { again = true; return }
    busy = true
    do {
      again = false
      let status
      try { status = await flushQueue(owner,uploadToken,controller.signal) }
      catch { status = 'Sync paused · retrying automatically' }
      if (!controller.signal.aborted) notify(status)
    } while (again && !controller.signal.aborted)
    busy = false
  }
  const events = ['online','offline','queue-changed','focus']
  for (const event of events) window.addEventListener(event,run)
  const timer = setInterval(run,30000)
  run()
  return () => {
    controller.abort()
    clearInterval(timer)
    for (const event of events) window.removeEventListener(event,run)
  }
}
