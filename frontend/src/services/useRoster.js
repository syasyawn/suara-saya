import {useState, useCallback, useEffect, useRef} from 'react'
import {useAuth} from '../context/AuthContext'
import {database} from './indexedDB'
import {readHistory,reconcile} from './activityService'

async function request(authFetch, path, options) {
  let response
  try {
    response = await authFetch('/api/students/' + path, {
      ...options, cache:'no-store', headers:{'Content-Type':'application/json'},
      signal:AbortSignal.timeout(12000)
    })
  } catch {
    throw Error(path === 'open' ? 'Cannot reach the server.' :
      'Cannot confirm the save. Reconnect and refresh the list before trying again.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || !Array.isArray(data?.students)) {
    throw Error(data?.message || 'Could not load students. Check the server version and try again.')
  }
  return data
}

export function useRoster() {
  const {account,authFetch} = useAuth()
  const owner = account.teacher.owner
  const key = 'roster:' + owner
  const [roster,setRoster] = useState(null)
  const [notice,setNotice] = useState('')
  const serial = useRef(0)

  const accept = useCallback(async (data,version) => {
    await reconcile(owner,data.removed)
    const missing = new Map(data.missing.map(row => [row.id,row]))
    const known = new Set([...data.deleted, ...data.students.map(s => s.id)])
    // Pending offline selections can be the only surviving reference to a profile.
    const history = await readHistory(owner).catch(() => [])
    for (const row of history) {
      const id = String(row.studentId)
      if (known.has(id)) continue
      const previous = missing.get(id)
      if (!previous || (previous.timestamp && previous.timestamp < row.timestamp)) {
        missing.set(id,{id,name:row.studentName,timestamp:row.timestamp})
      }
    }
    if (serial.current !== version) return
    setRoster({students:data.students,missing:[...missing.values()],live:true})
    setNotice('')
    try {
      const db = await database()
      if (serial.current !== version) return
      // Support needs stay in the protected dashboard. Only cache board essentials.
      const local = data.students.map(({id,name,age}) => ({id,name,age}))
      const tx = db.transaction('settings','readwrite')
      await Promise.all([tx.store.put(local,key),tx.store.put(true,key+':imported'),tx.done])
    } catch {
      if (version === serial.current) setNotice('Roster saved on the server. Offline copy unavailable.')
    }
  },[owner,key])

  const refresh = useCallback(async () => {
    const version = ++serial.current
    let local, imported
    try {
      const db = await database()
      local = await db.get('settings',key)
      imported = await db.get('settings',key+':imported')
    } catch { /* The server can still serve the roster. */ }
    if (version !== serial.current) return
    try {
      const data = await request(authFetch,'open',{
        method:'POST',body:JSON.stringify({previous:imported ? null : local})
      })
      await accept(data,version)
    } catch (error) {
      if (version !== serial.current) return
      setRoster(last => last ? {...last,live:false} : {
        students:Array.isArray(local) ? local : [],missing:[],live:false
      })
      setNotice(error.message + ' Showing saved names only. Reconnect to manage students.')
    }
  },[accept,authFetch,key])

  useEffect(() => {
    const load = () => { void refresh() }
    const timer = setTimeout(load,0)
    window.addEventListener('online',load)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('online',load)
      serial.current = serial.current + 1
    }
  },[refresh])

  async function save(profile,remove = false) {
    const version = ++serial.current
    const path = encodeURIComponent(profile.id)
    const result = remove
      ? await request(authFetch,path+'?revision='+profile.revision,{method:'DELETE'})
      : await request(authFetch,path,{method:'PUT',body:JSON.stringify(profile)})
    await accept(result,version)
    if (serial.current !== version) await refresh()
  }
  return {roster,notice,save,refresh}
}
