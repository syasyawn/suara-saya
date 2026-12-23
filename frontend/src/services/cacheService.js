import voices from '../data/offlineAudio.json'
import {database} from './indexedDB'

let current
let sequence = 0

// Keep generated friendly clips separate from older offline audio.
const friendlyKey = phrase => ['friendly-v1',phrase]
const generating = new Map()

export function isCustom(phrase) {
  return !!phrase && !Object.hasOwn(voices,phrase)
}

export function prepareFriendly(phrase, authFetch) {
  if (!isCustom(phrase)) return Promise.resolve(true)
  if (!generating.has(phrase)) {
    const job = cacheFriendly(phrase,authFetch)
      .catch(() => false)
      .finally(() => generating.delete(phrase))
    generating.set(phrase, job)
  }
  return generating.get(phrase)
}

async function cacheFriendly(phrase, authFetch) {
  const db = await database()
  const key = friendlyKey(phrase)
  if (await db.getKey('audio',key)) return true
  if (!navigator.onLine) return false
  const response = await authFetch('/api/speech/friendly',{
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({text:phrase}), signal:AbortSignal.timeout(18000)
  })
  if (!response.ok) return false
  const clip = await response.blob()
  if (!clip.size || !/^audio\/(wav|mpeg)\b/i.test(clip.type)) return false
  await db.put('audio',clip,key)
  return true
}

// Prefer an installed English voice so the device can speak even offline.
function englishVoice() {
  const voices = window.speechSynthesis.getVoices?.() || []
  const rank = v => (v.localService ? 20 : 0)
    + (/natural|neural/i.test(v.name) ? 6 : 0)
    + (/aria|jenny|zira|samantha|hazel|susan|female/i.test(v.name) ? 4 : 0)
    + (/^en[-_]US$/i.test(v.lang) ? 1 : 0)
  return voices.filter(v => /^en([-_]|$)/i.test(v.lang) && (navigator.onLine || v.localService))
    .sort((a,b) => rank(b) - rank(a))[0]
}

export function stopSpeech() {
  sequence++
  if (current) {
    current.pause()
    if (current.src.startsWith('blob:')) URL.revokeObjectURL(current.src)
    current = null
  }
  window.speechSynthesis?.cancel()
}

export async function speak(phrase, warn) {
  stopSpeech()
  const ticket = sequence
  const builtIn = Object.hasOwn(voices,phrase)
  const original = builtIn ? voices[phrase] : null

  function deviceVoice() {
    if (ticket !== sequence) return
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return warn()
    const message = new SpeechSynthesisUtterance(phrase)
    const chosen = englishVoice()
    if (chosen) message.voice = chosen
    message.lang = chosen?.lang || 'en-US'
    message.rate = 0.92
    message.pitch = 1.12
    message.onerror = () => { if (ticket === sequence) warn() }
    window.speechSynthesis.speak(message)
  }
  async function play(url, fallback) {
    if (ticket !== sequence) return
    const player = new Audio(url)
    current = player
    player.preservesPitch = true
    player.playbackRate = 1
    function failed() {
      if (ticket !== sequence || current !== player) return
      player.onerror = null
      current = null
      if (url.startsWith('blob:')) URL.revokeObjectURL(url)
      if (fallback) void play(fallback)
      else deviceVoice()
    }
    player.onerror = failed
    try { await player.play() } catch { failed() }
  }

  if (builtIn) {
    // Retain the original greeting where the second recording did not match.
    if (phrase !== 'Goodbye') {
      return play(original.replace('/voices/', '/voices/friendly/'), original)
    }
    return play(original)
  }
  try {
    const key = friendlyKey(phrase)
    const blob = await (await database()).get('audio',key)
    if (ticket !== sequence) return
    if (blob) return play(URL.createObjectURL(blob))
  } catch { /* Device speech still works when storage is unavailable. */ }
  deviceVoice()
}
