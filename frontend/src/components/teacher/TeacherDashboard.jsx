
import {useNavigate} from 'react-router-dom'
import {useRoster} from '../../services/useRoster'
import TeacherDialog from './TeacherDialog'
import StudentName from '../StudentName'
import {useAuth} from '../../context/AuthContext'
import ActivityHistory from './ActivityHistory'
import { useState, useRef, useEffect } from "react";
import "./TeacherDashboard.css";
import StudentManagement from "./StudentManagement";
import CustomiseBoard from "./CustomiseBoard";

function TeacherDetails({ onClose }) {
  const {account, updateProfile} = useAuth()
  const [email, setEmail] = useState(account.teacher.email || "")
  const [school, setSchool] = useState(account.teacher.school || "")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  async function save(event) {
    event.preventDefault()
    setError("")
    setSaving(true)
    try {
      await updateProfile(email.trim(), school.trim())
      onClose()
    } catch (err) {
      setError(err.message)
    } finally { setSaving(false) }
  }

  return (
    <form className="teacher-details" onSubmit={save}>
      <label>Email address
        <input type="email" required autoComplete="email" maxLength={254}
          value={email} onChange={e => setEmail(e.target.value)} />
      </label>
      <label>School / Centre
        <input required maxLength={140} autoComplete="organization"
          value={school} onChange={e => setSchool(e.target.value)} />
      </label>
      {error && <div role="alert">{error}</div>}
      <div>
        <button type="submit" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button>
        <button type="button" disabled={saving} onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}

function RecoverySettings({close}) {
  const {authFetch} = useAuth()
  const [code,setCode] = useState('')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)

  async function generate(event) {
    event.preventDefault()
    const form = event.currentTarget
    const pin = form.elements.pin.value
    form.reset()
    setBusy(true)
    setError('')
    try {
      const res = await authFetch('/api/auth/recovery-code', {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({pin})
      })
      const data = await res.json()
      if (!res.ok || !data.code) setError(data.message || 'Could not create a code.')
      else setCode(data.code)
    } catch {
      setError('Check your connection and try again.')
    } finally { setBusy(false) }
  }

  if (code) return <section className="teacher-details">
    <strong>Save your recovery code</strong>
    <code className="recovery-value">{code}</code>
    <span>Write this down and keep it away from the shared tablet. It works once and won’t appear here again.</span>
    <button type="button" onClick={close}>I’ve saved it</button>
  </section>
  return <form className="teacher-details" onSubmit={generate}>
    <span>Create an 8-digit code for Forgot PIN. It works once and replaces your previous code.</span>
    <label>Current PIN
      <input type="password" name="pin" inputMode="numeric" autoComplete="off" required
        pattern="[0-9]{4,6}" maxLength={6} disabled={busy} />
    </label>
    {error && <span role="alert">{error}</span>}
    <div><button type="submit" disabled={busy}>Create recovery code</button>
      <button type="button" disabled={busy} onClick={close}>Cancel</button></div>
  </form>
}

function TeacherMenu({name}) {
  const [panel,setPanel] = useState('')
  const menu = useRef(null)
  const toggle = useRef(null)
  function close() {
    setPanel('')
    toggle.current?.focus()
  }
  useEffect(() => {
    if (panel !== 'menu') return
    function outside(event) {
      if (!menu.current?.contains(event.target)) setPanel('')
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    return () => {
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
    }
  },[panel])
  return <div className="teacher-menu" ref={menu} onKeyDown={e => {
    if (panel === 'menu' && e.key === 'Escape') close()
  }}>
    <button type="button" className="teacher-profile" ref={toggle} aria-expanded={panel === 'menu'}
      onClick={() => setPanel(panel === 'menu' ? '' : 'menu')}>
      <span className="teacher-initial" aria-hidden="true">{Array.from(name)[0]?.toUpperCase()}</span>
      {name}<span aria-hidden="true">⌄</span>
    </button>
    {panel === 'menu' && <div className="teacher-options">
      <button onClick={() => setPanel('Edit profile')}>Edit profile</button>
      <button onClick={() => setPanel('PIN recovery')}>PIN recovery</button>
    </div>}
    {panel && panel !== 'menu' && <TeacherDialog title={panel} onClose={close}>
      {panel === 'Edit profile' ? <TeacherDetails onClose={close} /> : <RecoverySettings close={close} />}
    </TeacherDialog>}
  </div>
}

function TeacherDashboard({ icons, setIcons, logout }) {
  const [activePage, setActivePage] = useState("Home");

  const {account,startPractice,openClassBoard} = useAuth()
  const {roster,save,refresh,notice} = useRoster()
  const navigate = useNavigate()

  function board(student) {
    if (student) startPractice(student)
    else openClassBoard()
    navigate('/',{replace:true})
  }
  if (!roster) return <p role="status">Opening dashboard…</p>
  const {students} = roster
  const menuItems = [
    { name: "Home", icon: "🏠" },
    { name: "Students", icon: "👥" },
    { name: "Customise Board", icon: "🖼️" },
    { name: "Reports", icon: "📊" },
  ];

  const dashboardCards = [
    {
      name: "Students",
      icon: "👥",
      description: "Manage student profiles",
      count: `${students.length} ${students.length === 1 ? "student" : "students"}`,
      color: "green",
    },
    {
      name: "Customise Board",
      icon: "🖼️",
      description: "Edit categories, phrases and icons",
      count: `${icons.length} picture icons`,
      color: "blue",
    },
    {
      name: "Reports",
      icon: "📊",
      description: "View communication records",
      color: "pink",
    },
  ];

  return (
    <div className="teacher-dashboard">
      <header className="teacher-header">
        <div className="teacher-heading">
          <h2>🎓 Teacher Dashboard</h2>
          {account.teacher.school && <div className="teacher-school">{account.teacher.school}</div>}
        </div>

        <div className="teacher-header-actions">
          <TeacherMenu name={account.teacher.teacherName} />

          <button className="student-add-btn" onClick={() => board()}>Class board</button>
          <button
            className="teacher-logout-btn"
            onClick={logout}
          >
            Logout
          </button>
        </div>
      </header>

      <div className="teacher-layout">
        <aside className="teacher-sidebar">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`teacher-menu-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => setActivePage(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </aside>

        <main className="teacher-content">
          {notice && <div className="roster-notice" role="status">{notice} <button onClick={refresh}>Retry</button></div>}
          {activePage === "Home" ? (
            <>
              <h1>Welcome, {account.teacher.teacherName}!</h1>
              <section className="home-roster">
                <div>
                  <h2>My students <span>{students.length}</span></h2>
                  <button type="button" onClick={() => setActivePage("Students")}>Manage students →</button>
                </div>
                {roster.missing.length > 0 && <button className="home-restore" onClick={() => setActivePage("Students")}>
                  Review {roster.missing.length} {roster.missing.length === 1 ? "name" : "names"} found only in Reports
                </button>}
                {students.length > 0 ? <>
                  <p>Choose a student to start individual practice.</p>
                  <div className="home-names">{students.map(s =>
                    <button key={s.id} aria-label={'Start practice with '+s.name} onClick={() => board(s)}>
                      <StudentName name={s.name} id={s.id}/>
                    </button>
                  )}</div>
                </> : <p>Use Manage students to add your first student.</p>}
              </section>
              <div className="teacher-card-grid">
                {dashboardCards.map((card) => (
                  <button
                    key={card.name}
                    className={`teacher-card ${card.color}`}
                    onClick={() => setActivePage(card.name)}
                  >
                    <span className="teacher-card-icon">
                      {card.icon}
                    </span>
                    <h3>{card.name}</h3>

                    {card.count && (
                      <div className="teacher-card-count">
                        {card.count}
                      </div>
                    )}

                    <p>{card.description}</p>
                  </button>
                ))}
              </div>
            </>
          ) : activePage === "Students" ? (
            <StudentManagement roster={roster} save={save} refresh={refresh} onStart={board} />
          ) : activePage === "Customise Board" ? (
            <CustomiseBoard 
              icons={icons}
              setIcons={setIcons}
            />
          ) : (
            <ActivityHistory students={students} />
          )}
        </main>
      </div>
    </div>
  );
}

export default TeacherDashboard;
