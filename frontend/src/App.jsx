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
  { phrase: "I don't like this", image: "/images/food/I don_t like this.png" },
  { phrase: "I want dessert", image: "/images/food/I want dessert.png" },
  { phrase: "I want food", image: "/images/food/I want food.png" },
  { phrase: "I want more", image: "/images/food/I want more.png" },
  { phrase: "I want a snack", image: "/images/food/I want snack.png" },
  { phrase: "I want water", image: "/images/food/I want water.png" },
  { phrase: "I'm done", image: "/images/food/I_m done.png" },
  { phrase: "I'm full", image: "images/food/I_m full.png" },
  { phrase: "I'm hungry", image: "images/food/I_m hungry.png" },
  { phrase: "I'm thirsty", image: "/images/food/I_m thirsty.png" },
  { phrase: "It's delicious", image: "/images/food/It_s delicious.png" },
  { phrase: "It's spicy", image: "/images/food/It_s spicy.png" }
]

const feelingsItems = [
  { phrase: "I'm angry", image: "/images/feelings/I_m angry.png" },
  { phrase: "I'm bored", image: "/images/feelings/I_m bored.png" },
  { phrase: "I'm confused", image: "/images/feelings/I_m confused.png" },
  { phrase: "I'm excited", image: "/images/feelings/I_m excited.png" },
  { phrase: "I'm happy", image: "images/feelings/I_m happy.png" },
  { phrase: "I'm nervous", image: "/images/feelings/I_m nervous.png" },
  { phrase: "I'm sad", image: "/images/feelings/I_m sad.png" },
  { phrase: "I'm scared", image: "/images/feelings/I_m scared.png" },
  { phrase: "I'm shy", image: "/images/feelings/I_m shy.png" },
  { phrase: "I'm surprised", image: "/images/feelings/I_m surprised.png" },
  { phrase: "I'm tired", image: "/images/feelings/I_m tired.png" },
  { phrase: "I'm uncomfortable", image: "/images/feelings/I_m uncomfortable.png" },
]

const dailyItems = [
  { phrase: "I feel sick", image: "/images/daily-needs/I feel sick.png" },
  { phrase: "I need a tissue", image: "/images/daily-needs/I need a tissue.png" },
  { phrase: "I want to brush my teeth", image: "/images/daily-needs/I want to brush my teeth.png" },
  { phrase: "I want to change my clothes", image: "/images/daily-needs/I want to change my clothes.png" },
  { phrase: "I want to rest", image: "/images/daily-needs/I want to rest.png" },
  { phrase: "I want to shower", image: "/images/daily-needs/I want to shower.png" },
  { phrase: "I want to sleep", image: "/images/daily-needs/I want to sleep.png" },
  { phrase: "I want to use the toilet", image: "/images/daily-needs/I want to use the toilet.png" },
  { phrase: "I want to wash my hands", image: "/images/daily-needs/I want to wash my hands.png" },
  { phrase: "I'm cold", image: "/images/daily-needs/I_m cold.png" },
  { phrase: "I'm hot", image: "/images/daily-needs/I_m hot.png" },
  { phrase: "I'm hurt", image: "/images/daily-needs/I_m hurt.png" },
]

const activitiesItems = [
  { phrase: "I want to build with block", image: "/images/activities/I want to build with block.png" },
  { phrase: "I want to do a puzzle", image: "/images/activities/I want to do a puzzle.png" },
  { phrase: "I want to do my homework", image: "/images/activities/I want to do my homework.png" },
  { phrase: "I want to draw", image: "/images/activities/I want to draw.png" },
  { phrase: "I want to listen to a story", image: "/images/activities/I want to listen to a story.png" },
  { phrase: "I want to listen to music", image: "/images/activities/I want to listen to music.png" },
  { phrase: "I want to play a game", image: "/images/activities/I want to play a game.png" },
  { phrase: "I want to play ball", image: "/images/activities/I want to play ball.png" },
  { phrase: "I want to read", image: "/images/activities/I want to read.png" },
  { phrase: "I want to run", image: "/images/activities/I want to run.png" },
  { phrase: "I want to take a walk", image: "/images/activities/I want to take a walk.png" },
  { phrase: "I want to watch TV", image: "/images/activities/I want to watch TV.png" },
]

const peopleItems = [
  { phrase: "Goodbye", image: "/images/people/Goodbye.png" },
  { phrase: "Hi", image: "/images/people/Hi.png" },
  { phrase: "I need help", image: "/images/people/I need help.png" },
  { phrase: "I want my daddy", image: "/images/people/I want daddy.png" },
  { phrase: "I want my mommy", image: "/images/people/I want mommy.png" },
  { phrase: "I want my caregiver", image: "/images/people/I want my caregiver.png" },
  { phrase: "I want my family", image: "/images/people/I want my family.png" },
  { phrase: "I want my friends", image: "/images/people/I want my friends.png" },
  { phrase: "I want the teacher", image: "/images/people/I want the teacher.png" },
  { phrase: "I want to see the doctor", image: "/images/people/I want to see the doctor.png" },
  { phrase: "Stay with me", image: "images/people/Stay with me.png" },
]

const expressItems = [
  { phrase: "I don't like this", image: "/images/express-myself/I don_t like this.png" },
  { phrase: "I don't understand", image: "/images/express-myself/I don_t understand.png" },
  { phrase: "I want to tell you something", image: "/images/express-myself/I want to tell you something.png" },
  { phrase: "I'm sorry", image: "/images/express-myself/I_m sorry.png" },
  { phrase: "Leave me alone", image: "/images/express-myself/Leave me alone.png" },
  { phrase: "Listen to me", image: "/images/express-myself/Listen to me.png" },
  { phrase: "Look at that", image: "/images/express-myself/Look at that.png" },
  { phrase: "No, thank you", image: "/images/express-myself/No, thank you.png" },
  { phrase: "Please wait", image: "/images/express-myself/Please wait.png" },
  { phrase: "Please", image: "/images/express-myself/Please.png" },
  { phrase: "Something is wrong", image: "/images/express-myself/Something is wrong.png" },
  { phrase: "Stop", image: "/images/express-myself/Stop.png" },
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

    if (selectedCategory === 'Feelings') {
      return (
        <CategoryPage
          title="Feelings"
          items={feelingsItems}
          onBack={() => setSelectedCategory(null)}
        />
      )
    }

    if (selectedCategory === 'Daily Needs') {
      return (
        <CategoryPage
          title="Daily Needs"
          items={dailyItems}
          onBack={() => setSelectedCategory(null)}
        />
      )
    }

    if (selectedCategory === 'Activities') {
      return (
        <CategoryPage
          title="Activities"
          items={activitiesItems}
          onBack={() => setSelectedCategory(null)}
        />
      )
    }

    if (selectedCategory === 'People') {
      return (
        <CategoryPage
          title="People"
          items={peopleItems}
          onBack={() => setSelectedCategory(null)}
        />
      )
    }

    if (selectedCategory === 'Express Myself') {
      return (
        <CategoryPage
          title="Express Myself"
          items={expressItems}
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