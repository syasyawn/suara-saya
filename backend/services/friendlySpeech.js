const { execFile } = require('node:child_process')
const path = require('node:path')

// Fixed command. The teacher's phrase is plain UTF-8 data on stdin, never code.
const render = String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$reader = [System.IO.StreamReader]::new([Console]::OpenStandardInput(), [Text.Encoding]::UTF8)
$text = $reader.ReadToEnd()
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
$stream = New-Object System.IO.MemoryStream
try {
  $english = $voice.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.TwoLetterISOLanguageName -eq 'en' }
  $best = $english | Sort-Object @{Expression={ $_.VoiceInfo.Gender -eq 'Female' }; Descending=$true}, @{Expression={ $_.VoiceInfo.Culture.Name -eq 'en-US' }; Descending=$true} | Select-Object -First 1
  if (!$best) { throw 'No English voice' }
  $voice.SelectVoice($best.VoiceInfo.Name)
  $voice.SetOutputToWaveStream($stream)
  $safe = [System.Security.SecurityElement]::Escape($text)
  $language = $best.VoiceInfo.Culture.Name
  try {
    $voice.SpeakSsml('<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="' + $language + '"><prosody rate="-6%" pitch="+12%">' + $safe + '</prosody></speak>')
  } catch {
    # Some installed speech engines support plain text only.
    $voice.SetOutputToNull()
    $stream.Dispose()
    $stream = New-Object System.IO.MemoryStream
    $voice.SetOutputToWaveStream($stream)
    $voice.Rate = -1
    $voice.Speak($text)
  }
  $voice.SetOutputToNull()
  $bytes = $stream.ToArray()
  [Console]::OpenStandardOutput().Write($bytes, 0, $bytes.Length)
} finally {
  $voice.Dispose()
  $stream.Dispose()
  $reader.Dispose()
}`

function windowsSpeech(text) {
  const exe = path.join(process.env.SystemRoot || 'C:\\Windows',
    'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  return new Promise((resolve, reject) => {
    const child = execFile(exe, ['-NoProfile', '-NonInteractive', '-Command', render],
      { encoding:'buffer', windowsHide:true, timeout:10000, maxBuffer:8 * 1024 * 1024 },
      (err, bytes) => {
        if (err || bytes.length <= 44 || bytes.toString('ascii',0,4) !== 'RIFF' ||
            bytes.toString('ascii',8,12) !== 'WAVE') return reject(Error('Speech unavailable'))
        resolve({type:'audio/wav', bytes})
      })
    child.stdin.on('error', reject)
    child.stdin.end(text, 'utf8')
  })
}

let client
async function friendlySpeech(text) {
  // Only send phrases to Google when the operator explicitly selects cloud TTS.
  if (process.env.SUARA_FRIENDLY_TTS === 'google') {
    try {
      const { TextToSpeechClient } = require('@google-cloud/text-to-speech')
      client ??= new TextToSpeechClient()
      const [speech] = await client.synthesizeSpeech({
        input:{text},
        voice:{languageCode:'en-US', name:'en-US-Neural2-F'},
        audioConfig:{audioEncoding:'MP3', speakingRate:0.94, pitch:2}
      }, {timeout:6000, retry:null})
      if (speech.audioContent?.length) return {type:'audio/mpeg', bytes:Buffer.from(speech.audioContent)}
    } catch { /* Try the local English voice below. */ }
  }
  if (process.platform === 'win32') return windowsSpeech(text)
  throw Error('Device speech required')
}

module.exports = { friendlySpeech }

const { generateOrReuseSpeech } = require('../services/speechService');

const generateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many speech requests. Please try again shortly.' },
});

router.post('/generate', generateLimiter, async (req, res) => {
  try {
    const { text } = req.body || {};
    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ message: 'Please provide a valid text phrase.' });
    }
    if (text.trim().length > 300) {
      return res.status(400).json({ message: 'Phrase must be 300 characters or fewer.' });
    }
    const { filename, reused } = await generateOrReuseSpeech(text);
    const audioUrl = `${req.protocol}://${req.get('host')}/audio/${filename}`;
    return res.json({
      message: reused ? 'Existing audio reused successfully' : 'Speech generated successfully',
      audioUrl,
      reused,
    });
  } catch (error) {
    console.error('Error generating speech:', error);
    return res.status(500).json({ message: 'An error occurred while generating speech.' });
  }
});
