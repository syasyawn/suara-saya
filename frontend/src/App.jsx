import './App.css'
import ConnectionStatus from './components/ConnectionStatus'
import StudentName from './components/StudentName'
import Background from './components/Background'
import { Link } from 'react-router-dom'
import EmergencyButton from './components/EmergencyButton'
import { useAuth } from './context/AuthContext'
import { recordSelection } from './services/activityService'
import { playTapChime, playEmergencySiren } from './services/speechPlayer'
import { speak } from './services/cacheService'
import CategoryPage from './components/CategoryPage'
import { useState, useEffect } from 'react'
import { useIcons } from "./context/IconContext";
import { categories } from "./data/communicationData";

function App() {
  const [selectedCategory, setSelectedCategory] = useState(null)
  const { icons } = useIcons()
  const { practice, account, logout, boardTeacher } = useAuth()
  const [audioIssue, setAudioIssue] = useState('')
  const [saveIssue, setSaveIssue] = useState(false)
  useEffect(() => {
    if (account) logout()
  }, [account,logout])
  function playPhrase(item) {
    setAudioIssue('')
    speak(item.phrase, () => setAudioIssue(item.phrase + ' · Sound unavailable'))
  }
  function handleSelection(item) {
    // An optional tone must never prevent speech or recording.
    try {
      if (item.id === 'quick-help') playEmergencySiren()
      else if (!calm) playTapChime()
    } catch { /* Some devices disable Web Audio. */ }
    playPhrase(item)
    recordSelection(practice,item).catch(() => setSaveIssue(true))
  }

  const categoryItems = Object.fromEntries(
    categories.map((category) => [
      category.name,
      icons.filter((icon) => icon.category === category.name),
    ])
  )

  const [calm, setCalm] = useState(() => {
    try { return localStorage.getItem('calm') == '1' } catch { return false }
  })

  useEffect(() => {
    try { localStorage.setItem('calm', calm ? '1' : '0') } catch { /* optional preference */}
  }, [calm])

  return (
    <div className={calm ? 'app calm' : 'app'}>    {/* changes */}
      <Background calm={calm}/>

      <nav className="board-bar" aria-label="Board controls">
        {practice ? <StudentName name={practice.student.name} id={practice.student.id} practice /> :
          <span className="class-board-label">Class board</span>}
        <ConnectionStatus />
        <Link to="/teacher/login">{practice || boardTeacher ? '🔒 Back to teacher' : 'Teacher'}</Link>
      </nav>

      {/* added: the calm button (don't delete this) */}
      <button
        className="calm-toggle"
        onClick={() => setCalm((c) => !c)}
        aria-pressed={calm}
        aria-label="Toggle calm mode"
      >
        {calm ? '▶ Motion' : '⏸ Calm'}
      </button>
      {audioIssue && <div className="board-notice" role="alert">{audioIssue}</div>}
      {saveIssue && <div className="board-notice" role="alert">Cannot save activity. Please tell your teacher.</div>}

      {selectedCategory ? (
        <CategoryPage
          onSelect={handleSelection}
          onRepeat={playPhrase}
          title={selectedCategory}
          items={categoryItems[selectedCategory]}
          onBack={() => setSelectedCategory(null)}
        />
      ) : (
        <main className="home-page">
          <header className="page-header">
            <h1>Suara Saya</h1>
            <p>What would you like to say today?</p>
          </header>

          <section className="category-grid">
            {categories.map((category) => (
              <button
                className={`category-card ${category.color}`}
                key={category.name}
                onClick={() => setSelectedCategory(category.name)}
              >
                <img src={category.image} alt="" />
                <span>{category.name}</span>
              </button>
            ))}
          </section>

          <EmergencyButton onSelect={handleSelection} />
        </main>
      )}
    </div>
  )
}

export default App