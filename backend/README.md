#Suara Saya – Speech Generation API#

## 1. Overview

This backend module integrates Google Cloud Text-to-Speech API to convert English phrases into MP3 audio files.

Generated audio files are stored in the backend audio folder and can be accessed through their audio URLs.

The system also reuses existing audio files when the same phrase is requested again.

## 2. API Endpoint

**Generate Speech**

- Method: `POST`
- Endpoint: `/api/speech/generate`
- Content-Type: `application/json`

### Request Body

```json
{
  "text": "I want water"
}
```

### Successful Response (New Audio)

```json
{
  "message": "Speech generated successfully",
  "audioUrl": "http://localhost:5000/audio/filename.mp3"
}
```

### Successful Response (Existing Audio Reused)

```json
{
  "message": "Existing audio reused successfully",
  "audioUrl": "http://localhost:5000/audio/filename.mp3"
}
```

## 3. Error Responses

**400 Bad Request**

Returned when the text is missing, empty, or invalid.

```json
{
  "message": "Please provide a valid text phrase."
}
```

**500 Internal Server Error**

Returned when speech generation or audio file saving fails.

```json
{
  "message": "An error occurred while generating speech."
}
```

## 4. Accessing Generated Audio

Generated MP3 files are stored in:

`backend/audio/`

Audio can be accessed using the returned `audioUrl` through a browser or frontend application.

## 5. Audio Reuse Mechanism

The system uses SHA-256 hashing to generate a consistent filename based on the input phrase.

Before generating speech, the backend checks whether the corresponding audio file already exists.

- If the file exists, the existing audio URL is returned.
- If the file does not exist, Google Cloud Text-to-Speech generates a new MP3 file.

This reduces unnecessary speech generation requests and avoids storing duplicate audio files for the same normalized phrase.
