const router = require('express').Router()
const { rateLimit } = require('express-rate-limit')
const { requireTeacherAuth } = require('../middleware/requireTeacherAuth')
const { friendlySpeech } = require('../services/friendlySpeech')
const { generateOrReuseSpeech } = require('../services/speechService')

const limit = rateLimit({
  windowMs: 60000,
  limit: 60,
  keyGenerator: req => String(req.teacher.teacherId),
})

const generateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many speech requests. Please try again shortly.' },
})

let active = 0

router.post('/friendly', requireTeacherAuth, limit, async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : ''
  if (!text || text.length > 300 || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text)) {
    return res.sendStatus(400)
  }
  if (active >= 3) return res.sendStatus(429)
  active++
  try {
    const { type, bytes } = await friendlySpeech(text)
    res.set('Cache-Control', 'no-store').type(type).send(bytes)
  } catch {
    res.status(503).json({ message: 'Use the device voice.' })
  } finally {
    active--
  }
})

router.post('/generate', generateLimiter, async (req, res) => {
  try {
    const { text } = req.body || {}
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ message: 'Please provide a valid text phrase.' })
    }
    if (text.trim().length > 300) {
      return res.status(400).json({ message: 'Phrase must be 300 characters or fewer.' })
    }
    const { filename, reused } = await generateOrReuseSpeech(text)
    const audioUrl = `${req.protocol}://${req.get('host')}/audio/${filename}`
    return res.json({
      message: reused ? 'Existing audio reused successfully' : 'Speech generated successfully',
      audioUrl,
      reused,
    })
  } catch (error) {
    console.error('Error generating speech:', error)
    return res.status(500).json({ message: 'An error occurred while generating speech.' })
  }
})

module.exports = router