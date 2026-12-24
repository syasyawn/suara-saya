import {prepareUnlock,forgetUnlock,unlockBoard} from './boardUnlock'
import {createContext, useContext, useEffect, useState, useCallback} from 'react'
import {API,postJson} from './api'
import {watchQueue} from '../services/syncService'

const AuthContext = createContext(null)
const key = 'suara.practice.v1'
const returnKey = 'suara.board.teacher'
function restore() {
  try { return JSON.parse(sessionStorage.getItem(key)) }
  catch { return null }
}

export function AuthProvider({children}) {
  // The teacher token stays in memory. A board tab only retains a write-only credential.
  const [account,setAccount] = useState(null)
  const [practice,setPractice] = useState(restore)
  const [boardTeacher,setBoardTeacher] = useState(() => sessionStorage.getItem(returnKey))
  const [syncStatus,setSyncStatus] = useState('')
  const owner = account?.teacher.owner ?? practice?.owner
  const uploadToken = account?.uploadToken ?? practice?.uploadToken
  useEffect(() => {
    if (owner) return watchQueue(owner,uploadToken,setSyncStatus)
  },[owner,uploadToken])
  useEffect(() => {
    if (!account?.token) return
    const timer = setTimeout(() => {
      forgetUnlock()
      setAccount(null)
    }, Math.max(0,account.until-Date.now()))
    return () => clearTimeout(timer)
  },[account?.token,account?.until])
  const clearBoard = useCallback(() => {
    sessionStorage.removeItem(key)
    sessionStorage.removeItem(returnKey)
    sessionStorage.removeItem('suara.class.owner')
    setBoardTeacher(null)
    setAccount(null)
    setPractice(null)
    setSyncStatus('')
  },[])
  const logout = useCallback(() => {
    forgetUnlock()
    clearBoard()
  },[clearBoard])
  const token = account?.token
  const authFetch = useCallback(async (path, options = {}) => {
    const response = await fetch(API + path, {
      ...options,
      headers: {...options.headers, Authorization: 'Bearer ' + token}
    })
    if (response.status === 401) {
      forgetUnlock()
      setAccount(current => current?.token === token ? null : current)
    }
    return response
  },[token])
  async function login(teacherName,teacherPin) {
    let data, online = false
    const returning = practice?.teacherName || boardTeacher
    const until = Date.now() + 2 * 60 * 60 * 1000
    try {
      data = await postJson('/api/auth/verify-pin',{teacherName,teacherPin})
      data.until = until
      online = true
    } catch (err) {
      // Never override an authentication denial. Only a failed connection
      // permits the teacher who opened this board to unlock it locally.
      if (!err.offline) {
        if (err.status === 401 || err.status === 423) forgetUnlock()
        throw err
      }
      if (!returning || teacherName !== returning) throw Error('Reconnect for a new sign-in.',{cause:err})
      data = await unlockBoard(returning,teacherPin)
    }
    if (!data.teacher?.owner || !data.uploadToken || !data.token) throw Error('Check the backend version.')
    if (practice && practice.owner !== data.teacher.owner) {
      throw Error('Use the account that started this practice.')
    }
    if (online) {
      try { await prepareUnlock(data,teacherPin) }
      catch { forgetUnlock() }
    }
    clearBoard()
    setAccount(data)
  }
  async function updateProfile(email, school) {
    const response = await authFetch('/api/auth/profile', {
      method:'PATCH', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({email,school})
    })
    const details = await response.json()
    if (!response.ok) throw Error(details.message || 'Profile could not be saved.')
    setAccount(previous => previous?.token === token
      ? {...previous,teacher:{...previous.teacher, ...details}} : previous)
  }
  function openClassBoard() {
    sessionStorage.setItem(returnKey, account.teacher.teacherName)
    sessionStorage.setItem('suara.class.owner',account.teacher.owner)
    setBoardTeacher(account.teacher.teacherName)
    setAccount(null)
  }
  function startPractice(student) {
    const current = {teacherName:account.teacher.teacherName, student:{id:student.id,name:student.name}, sessionId:crypto.randomUUID(),
      owner:account.teacher.owner, uploadToken:account.uploadToken}
    sessionStorage.setItem(key,JSON.stringify(current))
    setPractice(current)
    setAccount(null)
  }
  return <AuthContext.Provider value={{token, authFetch, isAuthenticated:!!token, checking:false, account,login,logout,startPractice,practice,syncStatus,updateProfile,openClassBoard,boardTeacher}}>
    {children}
  </AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
