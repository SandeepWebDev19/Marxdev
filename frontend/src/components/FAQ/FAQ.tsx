import { useState } from "react";
import "./FAQ.css";

type FAQItem = {
  question: string;
  answer: string;
};

const faqData: FAQItem[] = [
  {
    question: "How do I create a diagram?",
    answer:
      "You can create a diagram in two ways: \n\n" +
    "1. Manually: Drag components from the left palette into the canvas and connect them using the link tools.\n\n" +
    "2. Using AI: Simply describe your desired diagram or workflow in the chat. You can type your prompt or use the microphone to speak your idea, and the AI assistant will automatically generate the diagram for you.",
  },
  {
    question: "How does validation work?",
    answer:
      "Click the Validation button in the header. The system checks your diagram against backend rules.",
  },
  {
    question: "How do I estimate costs?",
    answer:
      "Use the Cost Estimate button. The system analyzes your diagram and generates an estimated cost report.",
  },
  {
    question: "How do I change my Username or Location?",
    answer:
      "Go to Settings → Enter your new Username or Location →  Click Change Update profile.",
  },
  {
    question: "How do I change my password?",
    answer:
      "Go to Settings → Enter your old password → Enter new password → Click Change Password.",
  },
  {
    question: "How do I delete my account?",
    answer:
      "Go to Settings → Scroll to Danger Zone → Click Delete Account.",
  },
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="faq-container">
      <div className="faq-card">
        <h1 className="faq-title">Frequently Asked Questions</h1>

        {faqData.map((item, index) => (
          <div key={index} className="faq-item">
            <button
              className="faq-question"
              onClick={() => toggle(index)}
            >
              {item.question}
              <span className="faq-icon">
                {openIndex === index ? "−" : "+"}
              </span>
            </button>

            {openIndex === index && (
              <div className="faq-answer">
                {item.answer}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}