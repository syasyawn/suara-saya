const express = require("express");
const cors = require("cors");
const textToSpeech = require("@google-cloud/text-to-speech");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();

const client = new textToSpeech.TextToSpeechClient();
const audioDir = path.join(__dirname, "audio");

app.use(cors());
app.use(express.json());
app.use("/audio", express.static(audioDir));
app.post("/api/speech/generate", async (req, res) => {
  try {
    const { text } = req.body;

    //to check whether text is provided
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        message: "Please provide a valid text phrase.",
      });
    }

    //Prepare the request for Google Cloud Text-to-Speech API
    const request = {
      input: {
        text: text.trim(),
      },
      voice: {
        languageCode: "en-US",
        ssmlGender: "NEUTRAL",
      },
      audioConfig: {
        audioEncoding: "MP3",
      },
    };

    //To create a consistent filename based on the text input
    const phraseHash = crypto
      .createHash("sha256")
      .update(text.trim().toLowerCase())
      .digest("hex");

    const filename = `${phraseHash}.mp3`;

    //Check whether the audio file already exists
    const filePath = path.join(audioDir, filename);

    if (fs.existsSync(filePath)) {
      return res.json({
        message: "Existing audio reused successfully",
        audioUrl: `http://localhost:5000/audio/${filename}`,
      });
    }

    //Generate speech if the audio file does not exist
    const [response] = await client.synthesizeSpeech(request);

    //To save the audio file to the server
    await fs.promises.writeFile(filePath, response.audioContent);

    //To send the audio file URL in the response
    res.json({
      message: "Speech generated successfully",
      audioUrl: `http://localhost:5000/audio/${filename}`,
    });
  } catch (error) {
    console.error("Error generating speech:", error);

    res.status(500).json({
      message: "An error occurred while generating speech",
    });
  }
});

//Test route
app.get("/", (req, res) => {
  res.send("Suara Saya Backend is running!");
});

// Start the server
const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
