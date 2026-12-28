import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
export default function ProtectedRoute({children}) {
  const {account,practice,boardTeacher} = useAuth()
  return account ? children : <Navigate to={practice || boardTeacher ? "/" : "/teacher/login"} replace />
}
