// // frontend/src/components/MicButton.tsx

import React, { useState } from "react";
import styles from "./MicButton.module.css";
import { FiMic } from "react-icons/fi";
import toast from "react-hot-toast";

type MicButtonProps = { onResult: (text: string) => void };

const MicButton: React.FC<MicButtonProps> = ({ onResult }) => {
  const [listening, setListening] = useState(false);

  const handleMicClick = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error("Your browser does not support speech recognition");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);

    recognition.onresult = (event: any) => {
      const spokenText = event.results[0][0].transcript;
      onResult(spokenText);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      setListening(false);
    };

    recognition.start();
  };

  return (
    <button
      className={`${styles.micButton} ${listening ? styles.listening : styles.default}`}
      onClick={handleMicClick}
      title={listening ? "Listening..." : "Click to speak"}
    >
       <FiMic className="w-5 h-5" />
    </button>
  );
};

export default MicButton;

