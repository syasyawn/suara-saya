import { openDB } from 'idb'

let opening
export function database() {
  opening ??= openDB('SuaraSayaDB', 1, {
    upgrade(db) {
      const log = db.createObjectStore('activities', {keyPath: ['owner','activityId']})
      log.createIndex('teacher', 'owner')
      log.createIndex('queue', ['owner','syncStatus'])
      db.createObjectStore('settings')
      db.createObjectStore('audio')
    },
    terminated() { opening = undefined },
  }).catch(err => { opening = undefined; throw err })
  return opening
}
