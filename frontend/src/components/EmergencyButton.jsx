function EmergencyButton() {
  // Function to handle the emergency button click and play the speech
  const handleClick = async () => {
    try {
      // Send a request to the backend to generate speech for the emergency phrase
      const response = await fetch(
        "http://localhost:5000/api/speech/generate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ text: "I need help" }),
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
      // Display an error message if audio generation or playback fails
      console.error("Emergency audio error:", error);
    }
  };

  return (
    <footer className="emergency-section">
      <button className="emergency-button" onClick={handleClick}>
        🔔 I NEED HELP!
      </button>
    </footer>
  );
}

export default EmergencyButton;
