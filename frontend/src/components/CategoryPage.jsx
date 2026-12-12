import BackButton from './BackButton'
import EmergencyButton from './EmergencyButton'
import PictureCard from './PictureCard'

function CategoryPage({ title, items, onBack }) {
    return (
  <main className="home-page category-page">
    <BackButton onClick={onBack} />

    <h1>{title}</h1>

    <section className="picture-grid">
      {items.map((item) => (
        <PictureCard
          key={item.phrase}
          image={item.image}
          phrase={item.phrase}
        />
      ))}
    </section>

    <EmergencyButton />
  </main>
    )
}

export default CategoryPage