const router = require('express').Router()
const { rateLimit } = require('express-rate-limit')
const { requireTeacherAuth } = require('../middleware/requireTeacherAuth')
const { friendlySpeech } = require('../services/friendlySpeech')

const limit = rateLimit({
  windowMs:60000, limit:60, keyGenerator:req => String(req.teacher.teacherId)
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
    const {type, bytes} = await friendlySpeech(text)
    res.set('Cache-Control','no-store').type(type).send(bytes)
  } catch {
    res.status(503).json({message:'Use the device voice.'})
  } finally {
    active--
  }
})

module.exports = router
