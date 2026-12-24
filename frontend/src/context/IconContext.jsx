import { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext'
import { removedIcons } from '../services/activityService'
import { useStoredState } from '../services/useStoredState'
import { restoreBoard, sharedIcons, mergeBoard } from '../services/localCache'
import { initialIcons } from '../data/communicationData'

const IconContext = createContext(null)
function asBoard(data) {
  return Array.isArray(data) ? { icons:data, shared:[] } : data
}

export function IconProvider({ children }) {
  const {account,practice} = useAuth()
  const owner = account?.teacher.owner || practice?.owner || sessionStorage.getItem('suara.class.owner')
  const [hidden,setHidden] = useState(null)
  useEffect(() => {
    if (!owner) return
    let active = true
    function update({detail}) {
      if (detail.owner === owner) {
        active = false
        setHidden(detail)
      }
    }
    window.addEventListener('board-removals',update)
    removedIcons(owner).then(icons => {
      if (active) setHidden({owner,icons})
    }).catch(() => {})
    return () => {
      active = false
      window.removeEventListener('board-removals',update)
    }
  },[owner])
  const [data, setBoard, ready, error] = useStoredState('device-board', initialIcons, restoreBoard)
  useEffect(() => {
    if (!ready) return
    const controller = new AbortController()
    function refresh() {
      if (!navigator.onLine) return
      sharedIcons(controller.signal).then(remote => {
        if (!controller.signal.aborted && remote.length) setBoard(current => mergeBoard(asBoard(current),remote))
      }).catch(() => { /* Keep the saved board available offline. */ })
    }
    refresh()
    window.addEventListener('online', refresh)
    return () => {
      controller.abort()
      window.removeEventListener('online', refresh)
    }
  }, [ready,setBoard])

  function setIcons(update) {
    setBoard(current => {
      const board = asBoard(current)
      return {...board, icons:typeof update === 'function' ? update(board.icons) : update}
    })
  }
  if (!ready) return <p>Opening board…</p>
  const all = asBoard(data).icons
  const icons = hidden && hidden.owner === owner && hidden.icons.size
    ? all.filter(icon => !hidden.icons.has(String(icon.id))) : all
  return (
    <IconContext.Provider value={{ icons, setIcons }}>
      {error && <p role="alert">Board changes cannot be saved on this device.</p>}
      {children}
    </IconContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useIcons() {
  const context = useContext(IconContext)
  if (!context) throw new Error('useIcons must be used within IconProvider')
  return context
}
