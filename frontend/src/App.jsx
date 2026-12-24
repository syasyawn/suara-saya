import { useState, useEffect } from 'react'
import './App.css'
import Background from './components/Background'
import EmergencyButton from './components/EmergencyButton'
import CategoryPage from './components/CategoryPage'
import { useIcons } from './context/IconContext'
import { categories } from './data/communicationData'
import { Link } from 'react-router-dom'

function App() {
  const [selectedCategory, setSelectedCategory] = useState(null)
  const { icons } = useIcons()

  const [calm, setCalm] = useState(() => {
    try { return localStorage.getItem('calm') === '1' } catch { return false }
  })

  useEffect(() => {
    try { localStorage.setItem('calm', calm ? '1' : '0') } catch { /* ignore storage errors */ }
  }, [calm])

  function playPhrase(item) {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(item.phrase)
    utterance.lang = 'en-US'
    utterance.rate = 0.92
    window.speechSynthesis.speak(utterance)
  }

  function handleSelection(item) {
    playPhrase(item)
  }

  const categoryItems = Object.fromEntries(
    categories.map((category) => [
      category.name,
      icons.filter((icon) => icon.category === category.name),
    ])
  )

  return (
    <div className={calm ? 'app calm' : 'app'}>
      <Background calm={calm} />

      <button
        type="button"
        className="calm-toggle"
        onClick={() => setCalm((c) => !c)}
        aria-pressed={calm}
        aria-label="Toggle background motion"
      >
        {calm ? '▶ Motion' : '⏸ Calm'}
      </button>

            <Background calm={calm} />

      <button
        type="button"
        className="calm-toggle"
        onClick={() => setCalm((c) => !c)}
        aria-pressed={calm}
        aria-label="Toggle background motion"
      >
        {calm ? '▶ Motion' : '⏸ Calm'}
      </button>

      <Link to="/teacher/login" className="teacher-link-btn">
        🔒 Teacher
      </Link>

      {selectedCategory ? (
        <CategoryPage
          title={selectedCategory}
          items={categoryItems[selectedCategory]}
          onSelect={handleSelection}
          onRepeat={playPhrase}
          onBack={() => setSelectedCategory(null)}
        />
      ) : (
        <main className="home-page">
          <header className="page-header">
            <h1>Suara Saya</h1>
            <p>What would you like to say today?</p>
          </header>

          <section className="category-grid" aria-label="Communication categories">
            {categories.map((category) => (
              <button
                type="button"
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