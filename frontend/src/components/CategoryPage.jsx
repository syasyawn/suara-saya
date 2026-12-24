import { useEffect, useRef, useState } from 'react';
import BackButton from './BackButton';
import EmergencyButton from './EmergencyButton';
import PictureCard from './PictureCard';

export default function CategoryPage({ title, items = [], onBack, onSelect, onRepeat }) {
  const [lastSpoken, setLastSpoken] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  function select(item) {
    setLastSpoken(item);
    setActiveId(item.id);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setActiveId(null), 450);
    onSelect(item);
  }

  return (
    <main className="home-page category-page">
      <div className="category-top-row">
        <BackButton onClick={onBack} />
        {lastSpoken && (
          <button
            type="button"
            className="spoken-banner-pill"
            aria-label={`Repeat phrase: ${lastSpoken.phrase}`}
            onClick={() => onRepeat(lastSpoken)}
          >
            🔊 Repeat · {lastSpoken.phrase}
          </button>
        )}
      </div>

      <h1>{title}</h1>

      {items.length > 0 ? (
        <section className="picture-grid" aria-label={`${title} picture buttons`}>
          {items.map((item) => (
            <PictureCard
              key={item.id}
              image={item.image}
              emoji={item.emoji}
              phrase={item.phrase}
              active={activeId === item.id}
              onClick={() => select(item)}
            />
          ))}
        </section>
      ) : (
        <p className="empty-category-message" role="status">
          No pictures in this category yet. Ask your teacher to add one.
        </p>
      )}

      <EmergencyButton onSelect={onSelect} />
    </main>
  );
}