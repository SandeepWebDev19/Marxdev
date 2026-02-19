// frontend/src/components/MicButton.tsx
import React from "react";

type MicButtonProps = {
  onResult: (text: string) => void;
};

const MicButton: React.FC<MicButtonProps> = ({ onResult }) => {
  const handleMicClick = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Your browser does not support speech recognition");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: any) => {
      const spokenText = event.results[0][0].transcript;
      console.log("User said:", spokenText);
      onResult(spokenText); // here we are passing the text back to parent
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
    };

    recognition.start();
  };

  return <button onClick={handleMicClick}>🎤</button>;
};

export default MicButton;
