function PictureCard({ image, phrase }) {
  // Function to handle the click event and play the generated speech
  const handleClick = async () => {
    try {
      // Send a request to the backend to generate speech for the phrase
      const response = await fetch(
        "http://localhost:5000/api/speech/generate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ text: phrase }),
        },
      );

      // Check whether the speech generation request was successful
      if (!response.ok) {
        throw new Error("Speech generation failed");
      }

      // Retrieve the audio URL returned by the backend
      const data = await response.json();

      // Create an audio object and play the generated speech
      const audio = new Audio(data.audioUrl);
      await audio.play();
    } catch (error) {
      console.error("Audio playback error:", error);
    }
  };

  return (
    <button className="picture-card" onClick={handleClick}>
      <img src={image} alt={phrase} />
      <span>{phrase}</span>
    </button>
  );
}

export default PictureCard;
