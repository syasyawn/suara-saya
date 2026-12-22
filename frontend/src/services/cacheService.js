import voices from '../data/offlineAudio.json'
import {database} from './indexedDB'

const speechServer = import.meta.env.VITE_SPEECH_URL?.replace(/\/$/,'')
let current
let sequence = 0

// Only request custom speech from the configured service. Cache the actual MP3.
export async function prepareAudio(phrase) {
  if (Object.hasOwn(voices,phrase)) return
  const db = await database()
  const local = await db.get('audio',phrase)
  if (local || !navigator.onLine || !speechServer) return local
  const response = await fetch(speechServer + '/api/speech/generate',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({text:phrase}),signal:AbortSignal.timeout(6000)
  })
  if (!response.ok) throw Error('Could not generate audio')
  const path = new URL((await response.json()).audioUrl,speechServer).pathname
  if (!/^\/audio\/[a-f0-9]+\.mp3$/.test(path)) throw Error('Unexpected audio path')
  const media = await fetch(speechServer + path,{signal:AbortSignal.timeout(6000)})
  if (!media.ok) throw Error('Audio unavailable')
  const blob = await media.blob()
  if (!blob.size || !blob.type.startsWith('audio/')) throw Error('Invalid media')
  await db.put('audio',blob,phrase)
  return blob
}

export async function speak(phrase, warn) {
  const ticket = ++sequence
  current?.pause()
  if (current?.src.startsWith('blob:')) URL.revokeObjectURL(current.src)
  window.speechSynthesis?.cancel()
  try {
    const builtIn = Object.hasOwn(voices,phrase)
    const blob = builtIn ? null : await (await database()).get('audio',phrase)
    if (ticket !== sequence) return
    if (!builtIn && !blob) {
      prepareAudio(phrase).catch(() => {})
      throw Error('Use device voice')
    }
    current = new Audio(builtIn ? voices[phrase] : URL.createObjectURL(blob))
    await current.play()
  } catch {
    if (ticket !== sequence) return
    if (!window.speechSynthesis) return warn()
    const message = new SpeechSynthesisUtterance(phrase)
    message.lang = 'en-US'
    message.rate = 0.92
    message.pitch = 1.05
    message.onerror = () => { if (ticket === sequence) warn() }
    window.speechSynthesis.speak(message)
  }
}
