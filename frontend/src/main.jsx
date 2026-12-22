import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'
import { IconProvider } from "./context/IconContext";
import ProtectedRoute from './components/ProtectedRoute'
import TeacherLogin from './pages/TeacherLogin'
import TeacherDashboard from './pages/TeacherDashboard'
import TeacherSignup from './pages/TeacherSignup'
import TeacherForgotPin from './pages/TeacherForgotPIN'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <IconProvider>
        <Routes>
          {/* STUDENT: no login needed  */}
          <Route path="/" element={<App />} />

          {/* TEACHER: login page + protected dashboard */}
          <Route path="/teacher/login" element={<TeacherLogin />} />
          <Route path="/teacher/signup" element={<TeacherSignup />} />
          <Route path="/teacher/forgot-pin" element={<TeacherForgotPin />} /> 
          <Route
            path="/teacher/dashboard"
            element={
              <ProtectedRoute>
                <TeacherDashboard />
              </ProtectedRoute>
            }
          />
        </Routes>
        </IconProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {
    window.dispatchEvent(new Event('offline-install-failed'))
  })
}
