import {createContext, useContext, useEffect, useState, useCallback} from 'react'
import {API,postJson} from './api'
import {watchQueue} from '../services/syncService'

const AuthContext = createContext(null)
const key = 'suara.practice.v1'
function restore() {
  try { return JSON.parse(sessionStorage.getItem(key)) }
  catch { return null }
}

export function AuthProvider({children}) {
  // The teacher token stays in memory. A board tab only retains a write-only credential.
  const [account,setAccount] = useState(null)
  const [practice,setPractice] = useState(restore)
  const [syncStatus,setSyncStatus] = useState('')
  const owner = account?.teacher.owner ?? practice?.owner
  const uploadToken = account?.uploadToken ?? practice?.uploadToken
  useEffect(() => {
    if (owner) return watchQueue(owner,uploadToken,setSyncStatus)
  },[owner,uploadToken])
  useEffect(() => {
    if (!account) return
    const timer = setTimeout(() => setAccount(null), 2 * 60 * 60 * 1000)
    return () => clearTimeout(timer)
  },[account])
  const logout = useCallback(() => {
    sessionStorage.removeItem(key)
    setAccount(null)
    setPractice(null)
    setSyncStatus('')
  },[])
  const token = account?.token
  const authFetch = useCallback(async (path, options = {}) => {
    const response = await fetch(API + path, {
      ...options,
      headers: {...options.headers, Authorization: 'Bearer ' + token}
    })
    if (response.status === 401) setAccount(current => current?.token === token ? null : current)
    return response
  },[token])
  async function login(teacherName,teacherPin) {
    const data = await postJson('/api/auth/verify-pin',{teacherName,teacherPin})
    if (!data.teacher?.owner || !data.uploadToken || !data.token) throw Error('Check the backend version.')
    logout()
    setAccount(data)
  }
  function startPractice(student) {
    const current = {student:{id:student.id,name:student.name}, sessionId:crypto.randomUUID(),
      owner:account.teacher.owner, uploadToken:account.uploadToken}
    sessionStorage.setItem(key,JSON.stringify(current))
    setPractice(current)
    setAccount(null)
  }
  return <AuthContext.Provider value={{token, authFetch, isAuthenticated:!!token, checking:false, account,login,logout,startPractice,practice,syncStatus}}>
    {children}
  </AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
