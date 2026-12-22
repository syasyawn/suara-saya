import BackButton from './BackButton'
import EmergencyButton from './EmergencyButton'
import PictureCard from './PictureCard'

function CategoryPage({ title, items, onBack, onSelect }) {
    return (
  <main className="home-page category-page">
    <BackButton onClick={onBack} />

    <h1>{title}</h1>

    <section className="picture-grid">
      {items.map((item) => (
        <PictureCard
          key={item.id}
          onClick={() => onSelect(item)}
          image={item.image}
          phrase={item.phrase}
        />
      ))}
    </section>

    <EmergencyButton onSelect={onSelect} />
  </main>
    )
}

export default CategoryPage