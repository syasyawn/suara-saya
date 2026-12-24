const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const AUDIO_DIR = path.join(__dirname, '..', 'audio');
let ttsClient = null;

function getTtsClient() {
  if (!ttsClient) {
    const textToSpeech = require('@google-cloud/text-to-speech');
    ttsClient = new textToSpeech.TextToSpeechClient();
  }
  return ttsClient;
}

function getAudioFilename(phrase) {
  const normalized = phrase.trim().toLowerCase();
  const hash = crypto.createHash('sha256').update(normalized).digest('hex');
  return `${hash}.mp3`;
}

async function generateOrReuseSpeech(phrase) {
  const trimmed = phrase.trim();
  const filename = getAudioFilename(trimmed);
  const filePath = path.join(AUDIO_DIR, filename);

  await fs.promises.mkdir(AUDIO_DIR, { recursive: true });
  if (fs.existsSync(filePath)) return { filename, reused: true };

  const [response] = await getTtsClient().synthesizeSpeech({
    input: { text: trimmed },
    voice: { languageCode: 'en-US', ssmlGender: 'NEUTRAL' },
    audioConfig: { audioEncoding: 'MP3' },
  });
  await fs.promises.writeFile(filePath, response.audioContent);
  return { filename, reused: false };
}

module.exports = { AUDIO_DIR, generateOrReuseSpeech, getAudioFilename };