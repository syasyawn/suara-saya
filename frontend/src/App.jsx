import './App.css'
import Background from './components/Background'
import BackButton from './components/BackButton'
import EmergencyButton from './components/EmergencyButton'
import PictureCard from './components/PictureCard'
import CategoryPage from './components/CategoryPage'
import { useState, useEffect } from 'react'
import TeacherDashboard from './components/teacher/TeacherDashboard'

import {
  categories,
  initialIcons,
} from './data/communicationData'

function App() {
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [icons, setIcons] = useState(initialIcons)

  const [calm, setCalm] = useState(() => {
    try { return localStorage.getItem('calm') === '1' } catch { return false }
  })

  useEffect(() => {
    try { localStorage.setItem('calm', calm ? '1' : '0') } catch {}
  }, [calm])

  const categoryItems = Object.fromEntries(
    categories.map((category) => [
      category.name,
      icons.filter((icon) => icon.category === category.name),
    ])
  )

  if (window.location.pathname === '/teacher-preview') {
    return (
      <TeacherDashboard 
        icons={icons}
        setIcons={setIcons}
      />
    )
  }
  return (
    <div className={calm ? 'app calm' : 'app'}>
      <Background calm={calm} />

      <button
        className="calm-toggle"
        onClick={() => setCalm((c) => !c)}
        aria-pressed={calm}
        aria-label="Toggle background motion"
      >
        {calm ? '▶ Motion' : '⏸ Calm'}
      </button>

      {selectedCategory ? (
        <CategoryPage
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

          <EmergencyButton />
        </main>
      )}
    </div>
  )
}

export default App