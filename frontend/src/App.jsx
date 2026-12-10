import './App.css'
import Background from './components/Background'
import BackButton from './components/BackButton'
import EmergencyButton from './components/EmergencyButton'
import PictureCard from './components/PictureCard'
import CategoryPage from './components/CategoryPage'

const categories = [
  {
    name: 'Food & Drinks',
    image: '/images/categories/food and drinks.png',
    color: 'food',
  },

  {
    name: 'Feelings',
    image: '/images/categories/feelings.png',
    color: 'feelings',
  },

  {
    name: 'Daily Needs',
    image: '/images/categories/daily needs.png',
    color: 'daily',
  },

  {
    name: 'Activities',
    image: '/images/categories/activities.png',
    color: 'activities',
  },

  {
    name: 'People',
    image: '/images/categories/people.png',
    color: 'people',
  },

  {
    name: 'Express Myself',
    image: '/images/categories/express.png',
    color: 'express'
  },
]

import { useState } from 'react'

const foodItems = [
  {
    phrase: "I don't like this",
    image: "/images/food/I don_t like this.png"
  },
  {
    phrase: "I want dessert",
    image: "/images/food/I want dessert.png"
  },
  {
    phrase: "I want food",
    image: "/images/food/I want food.png"
  },
  {
    phrase: "I want more",
    image: "/images/food/I want more.png"
  },
  {
    phrase: "I want a snack",
    image: "/images/food/I want snack.png"
  },
  {
    phrase: "I want water",
    image: "/images/food/I want water.png"
  },
  {
    phrase: "I'm done",
    image: "/images/food/I_m done.png"
  },
  {
    phrase: "I'm full",
    image: "images/food/I_m full.png"
  },
  {
    phrase: "I'm hungry",
    image: "images/food/I_m hungry.png"
  },
  {
    phrase: "I'm thirsty",
    image: "/images/food/I_m thirsty.png"
  },
  {
    phrase: "It's delicious",
    image: "/images/food/It_s delicious.png"
  },
  {
    phrase: "It's spicy",
    image: "/images/food/It_s spicy.png"
  }
]

function App() {
  const [selectedCategory, setSelectedCategory] = useState(null)
     if (selectedCategory === 'Food & Drinks') {
      return (
        <CategoryPage
          title="Food & Drinks"
          items={foodItems}
          onBack={() => setSelectedCategory(null)}
        />
      )
    }
  return (
    <main className="home-page">
      <Background />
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
    
  )
}

export default App