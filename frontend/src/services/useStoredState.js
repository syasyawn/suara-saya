import {useState, useEffect} from 'react'
import {database} from './indexedDB'

// Mount the owner-specific component with key={owner} so rosters never cross accounts.
export function useStoredState(key, initial, restore) {
  const [value, setValue] = useState(initial)
  const [loaded,setLoaded] = useState(false)
  const [error,setError] = useState(false)
  useEffect(() => {
    let ignore = false
    database().then(db => db.get('settings',key)).then(data =>
      data === undefined && restore ? restore() : data
    ).then(data => {
      if (!ignore && data !== undefined) setValue(data)
    }).catch(() => { if (!ignore) setError(true) })
      .finally(() => { if (!ignore) setLoaded(true) })
    return () => { ignore = true }
  },[key,restore])
  useEffect(() => {
    if (loaded && !error) database().then(db => db.put('settings',value,key)).catch(() => setError(true))
  },[value,key,loaded,error])
  return [value,setValue,loaded,error]
}
