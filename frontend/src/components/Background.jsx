import { useEffect, useState } from 'react'
import './Background.css'

/* ---------- Data ---------- */

const CLOUDS = [
  { top: '6%',  left: '6%', size: 150, duration: 120, delay: -30,  opacity: 0.9 },
  { top: '24%', left: '82%', size: 110, duration: 170, delay: -100, opacity: 0.8 },
  { top: '48%', left: '3%', size: 120, duration: 140, delay: -60,  opacity: 0.8 },
  { top: '10%', left: '58%', size: 80,  duration: 200, delay: -150, opacity: 0.6 },
]

const BIRDS = [
  { top: '14%', width: 54, duration: 55, delay: -10, color: '#5f7391' },
  { top: '30%', width: 40, duration: 75, delay: -45, color: '#7a8ca8' },
  { top: '22%', width: 34, duration: 95, delay: -70, color: '#8a9bb5' },
]

// Kept left and right of centre so they stay clear of the "I NEED HELP" button
const FLOWERS = [
  { left: '5%',  bottom: 24, height: 72, petal: '#ff9fb8', center: '#ffd93b', delay: '0s' },
  { left: '13%', bottom: 14, height: 58, petal: '#ffffff', center: '#ffc21a', delay: '0.6s' },
  { left: '22%', bottom: 30, height: 80, petal: '#c7b3ff', center: '#ffe27a', delay: '1.2s' },
  { left: '31%', bottom: 12, height: 56, petal: '#ffb27a', center: '#fff1a0', delay: '0.3s' },
  { left: '66%', bottom: 14, height: 60, petal: '#ff9fb8', center: '#fff1a0', delay: '0.9s' },
  { left: '75%', bottom: 30, height: 78, petal: '#ffffff', center: '#ffc21a', delay: '1.5s' },
  { left: '84%', bottom: 16, height: 62, petal: '#c7b3ff', center: '#ffd93b', delay: '0.4s' },
  { left: '93%', bottom: 26, height: 74, petal: '#ffb27a', center: '#ffe27a', delay: '1s' },
]

const RAINBOW = [
  ['#ff9aa2', 190], ['#ffc994', 176], ['#fff1a0', 162],
  ['#b5ead7', 148], ['#a0d8ef', 134], ['#c7b9ff', 120],
]

const RAY_POINTS = Array.from({ length: 24 })
  .map((_, i) => {
    const a = (i * 15 * Math.PI) / 180
    const r = i % 2 === 0 ? 88 : 62
    return `${(100 + Math.cos(a) * r).toFixed(1)},${(100 + Math.sin(a) * r).toFixed(1)}`
  })
  .join(' ')

/* ---------- Rainbow: fades in for ~10s every minute or two ---------- */

function useRainbow(enabled) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!enabled || reduced) {
      setShow(false)
      return undefined
    }

    let waitTimer
    let showTimer
    const schedule = (first) => {
      const wait = first ? 15000 + Math.random() * 15000 : 60000 + Math.random() * 60000
      waitTimer = setTimeout(() => {
        setShow(true)
        showTimer = setTimeout(() => {
          setShow(false)
          schedule(false)
        }, 10000)
      }, wait)
    }
    schedule(true)

    return () => {
      clearTimeout(waitTimer)
      clearTimeout(showTimer)
      setShow(false)
    }
  }, [enabled])

  return show
}

/* ---------- Pieces ---------- */

function Sun() {
  return (
    <div className="bg-sun-travel bg-ambient">
      <svg className="bg-sun bg-ambient" viewBox="0 0 200 200" width="180" height="180">
        <polygon
          className="bg-sun-rays bg-ambient"
          points={RAY_POINTS}
          fill="#ffe27a"
          stroke="#ffe27a"
          strokeWidth="8"
          strokeLinejoin="round"
        />
        <g className="bg-sun-core bg-ambient">
          <circle cx="100" cy="100" r="54" fill="#ffd93b" stroke="#ffc21a" strokeWidth="4" />
          <circle cx="84" cy="94" r="5" fill="#8a5a00" />
          <circle cx="116" cy="94" r="5" fill="#8a5a00" />
          <path d="M82 112 Q100 130 118 112" fill="none" stroke="#8a5a00" strokeWidth="5" strokeLinecap="round" />
          <circle cx="70" cy="108" r="7" fill="#ffb199" opacity="0.6" />
          <circle cx="130" cy="108" r="7" fill="#ffb199" opacity="0.6" />
        </g>
      </svg>
    </div>
  )
}

function Cloud({ top, left, size, duration, delay, opacity }) {
  return (
    <div
      className="bg-cloud bg-ambient"
      style={{
        '--top': top,
        '--left': left,
        '--size': `${size}px`,
        '--duration': `${duration}s`,
        '--delay': `${delay}s`,
        '--opacity': opacity,
      }}
    >
      <svg className="bg-cloud-shape bg-ambient" viewBox="0 0 200 100">
        <g fill="#fff">
          <circle cx="60" cy="60" r="30" />
          <circle cx="100" cy="45" r="38" />
          <circle cx="146" cy="58" r="30" />
          <rect x="35" y="60" width="140" height="30" rx="15" />
        </g>
      </svg>
    </div>
  )
}

function Bird({ top, width, duration, delay, color }) {
  return (
    <div
      className="bg-bird bg-ambient"
      style={{ top, animationDuration: `${duration}s`, animationDelay: `${delay}s` }}
    >
      <svg
        className="bg-bird-wings bg-ambient"
        viewBox="0 0 60 30"
        style={{ width, animationDelay: `${delay}s` }}
      >
        <path
          d="M4 22 Q16 2 30 18 Q44 2 56 22"
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}

function Flower({ left, bottom, height, petal, center, delay }) {
  const width = Math.round(height * 0.6)

  return (
    <div
      className="bg-flower bg-ambient"
      style={{ left, bottom, height, width, animationDelay: delay }}
    >
      <svg viewBox="0 0 60 100" width="100%" height="100%">
        <path d="M30 100 V38" stroke="#5aa862" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M30 76 Q14 72 12 62 Q28 62 30 76 Z" fill="#6dbb73" />
        <path d="M30 66 Q46 62 48 52 Q32 52 30 66 Z" fill="#6dbb73" />
        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const a = (deg * Math.PI) / 180
          return (
            <circle
              key={deg}
              cx={(30 + Math.cos(a) * 11).toFixed(1)}
              cy={(30 + Math.sin(a) * 11).toFixed(1)}
              r="8"
              fill={petal}
            />
          )
        })}
        <circle cx="30" cy="30" r="7.5" fill={center} />
      </svg>
    </div>
  )
}

/* ---------- Scene ---------- */

function Background({ calm = false }) {
  const rainbowOn = useRainbow(!calm)

  return (
    <div className="bg-scene" aria-hidden="true">
      <div className="bg-sky" />

      <Sun />

      <div className={`bg-rainbow${rainbowOn ? ' is-on' : ''}`}>
        <svg viewBox="0 0 400 200">
          {RAINBOW.map(([color, r]) => (
            <path
              key={color}
              d={`M${200 - r} 200 A${r} ${r} 0 0 1 ${200 + r} 200`}
              fill="none"
              stroke={color}
              strokeWidth="14"
            />
          ))}
        </svg>
      </div>

      {BIRDS.map((b, i) => (
        <Bird key={i} {...b} />
      ))}

      {CLOUDS.map((c, i) => (
        <Cloud key={i} {...c} />
      ))}

      <div className="bg-hills">
        <div className="bg-hill bg-hill-a" />
        <div className="bg-hill bg-hill-b" />
        <div className="bg-hill bg-hill-c" />
        <div className="bg-hill bg-hill-d" />
        {FLOWERS.map((f, i) => (
          <Flower key={i} {...f} />
        ))}
      </div>
    </div>
  )
}

export default Background