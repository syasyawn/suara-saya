import { useEffect, useRef, useState } from 'react'
import BackButton from './BackButton'
import EmergencyButton from './EmergencyButton'
import PictureCard from './PictureCard'

function CategoryPage({ title, items, onBack, onSelect, onRepeat }) {
  const [lastSpoken, setLastSpoken] = useState(null)
  const [activeId, setActiveId] = useState(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  function select(item) {
    setLastSpoken(item)
    setActiveId(item.id)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setActiveId(null), 450)
    onSelect(item)
  }

  return (
    <main className="home-page category-page">
      <div className="category-top-row">
        <BackButton onClick={onBack} />
        {lastSpoken && (
          <button type="button" className="spoken-banner-pill" onClick={() => onRepeat(lastSpoken)}>
            🔊 Repeat · {lastSpoken.phrase}
          </button>
        )}
      </div>
      <h1>{title}</h1>
      <section className="picture-grid">
        {items.map(item => (
          <PictureCard key={item.id} image={item.image} phrase={item.phrase}
            active={activeId === item.id} onClick={() => select(item)} />
        ))}
      </section>
      <EmergencyButton onSelect={onSelect} />
    </main>
  )
}

export default CategoryPage
