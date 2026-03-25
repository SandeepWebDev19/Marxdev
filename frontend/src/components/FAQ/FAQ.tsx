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
    question: "How can I export or import diagrams?",
    answer: "special:export-import",
  },
  {
    question: "Can I upload an existing diagram or image and continue working on it?",
    answer: "special:image-import",
  },
  {
    question: "How does validation work?",
    answer: "special:validation",
  },
  {
    question: "How do I estimate costs?",
    answer: "special:cost-explanation",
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
    answer: "Go to Settings → Scroll to Danger Zone → Click Delete Account.",
  },
  {
    question: "Does ArchiFlow offer different subscription plans?",
    answer:
      "Yes. ArchiFlow offers three subscription tiers: Free, Standard, and Premium. Each plan provides different features and capabilities. You can compare them in the Pricing & Plans section.",
  },
  {
    question: "Does ArchiFlow integrate with other tools?",
    answer:
      "Yes. ArchiFlow integrates with tools like Confluence and GitHub to help streamline your workflow. More details are available in the Integrations section.",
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
            <button className="faq-question" onClick={() => toggle(index)}>
              {item.question}
              <span className="faq-icon">
                {openIndex === index ? "−" : "+"}
              </span>
            </button>

            {openIndex === index && (
              <div className="faq-answer">
                {openIndex === index && (
                  <div className="faq-answer">
                    {item.question === "How do I create a diagram?" ? (
                      <div>
                        <p>You can create a diagram in two ways:</p>

                        <p>
                          <strong>1. Manually:</strong> Drag components from the
                          left palette into the canvas and connect them using
                          the link tools.
                        </p>

                        <p>
                          <strong>2. Using AI:</strong> Simply describe your
                          desired diagram or workflow in the chat. You can type
                          your prompt or use the microphone to speak your idea,
                          and the AI assistant will automatically generate the
                          diagram for you.
                        </p>
                      </div>
                    ) : item.answer === "special:export-import" ? (
                      <div className="faq-special">
                        <p>
                          You can export your diagram in multiple professional
                          formats:
                        </p>

                        <ul>
                          <li>
                            <strong>JSON</strong> - Full diagram data with all
                            nodes & edges
                          </li>
                          <li>
                            <strong>CSV</strong> - Spreadsheet format (nodes and
                            edges tables)
                          </li>
                          <li>
                            <strong>XML</strong> - Structured hierarchical
                            format
                          </li>
                          <li>
                            <strong>Turtle / N3</strong> - RDF format for
                            semantic web
                          </li>
                          <li>
                            <strong>JSON-LD</strong> - Linked data JSON format
                          </li>
                          <li>
                            <strong>PNG</strong> - Visual diagram screenshot
                          </li>
                        </ul>

                        <p>
                          You can also import supported formats to restore or
                          continue working on previously saved diagrams.
                        </p>
                      </div>
                    ) : item.answer === "special:validation" ? (
                      <div className="faq-special">
                        <p>
                          Click the Validation button in the header. The system
                          checks your diagram against backend rules. The
                          validation rules are as follows:
                        </p>
                        <ul>
                          <li>
                            <strong>Trust:</strong> Only Realm to Realm
                          </li>
                          <li>
                            <strong>Invocation:</strong> Application to Service
                            and Service to Service only
                          </li>
                          <li>
                            <strong>Legacy connection:</strong> Application to
                            Data Provider / Process Unit or Service to Data
                            Provider / Process Unit
                          </li>
                          <li>
                            <strong>Contains (Realm):</strong> Realm contains
                            one or more elements (Applications, Services,
                            Identity Provider, Data Unit, Process Unit, etc.)
                          </li>
                          <li>
                            <strong>Identity provider:</strong> No use edges
                          </li>
                        </ul>
                      </div>
                    ) : item.answer === "special:cost-explanation" ? (
                      <div className="faq-special">
                        <p>
                          ArchiFlow estimates costs by comparing pricing across AWS, Azure, and
                          GCP, then averaging them into a single value.
                        </p>

                        <h4>Example (Database – Medium Tier)</h4>
                        <ul>
                          <li>AWS RDS: €53.36/month</li>
                          <li>Azure PostgreSQL: €94.74/month</li>
                          <li>GCP Cloud SQL: €87.40/month</li>
                        </ul>

                        <p>
                          <strong>Average calculation:</strong><br />
                          (€53.36 + €94.74 + €87.40) / 3 = <strong>€78.50/month</strong>
                        </p>

                        <p>
                          This value becomes the <strong>"Medium"</strong> tier cost for that
                          component.
                        </p>

                        <h4>What do tiers mean?</h4>

                        <p>
                          <strong>Important:</strong> Tiers represent infrastructure size, not
                          cheaper or more expensive versions of the same thing.
                        </p>

                        <table className="faq-table">
                          <thead>
                            <tr>
                              <th>Tier</th>
                              <th>What it means</th>
                              <th>Database example</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td className="tier low">Low</td>
                              <td>Minimal, free-tier, serverless</td>
                              <td><code>db.t3.micro</code> (tiny managed DB)</td>
                            </tr>
                            <tr>
                              <td className="tier medium">Medium</td>
                              <td>Production-grade, moderate scale</td>
                              <td>Standard production DB</td>
                            </tr>
                            <tr>
                              <td className="tier high">High</td>
                              <td>Enterprise, multi-AZ, dedicated</td>
                              <td>Large HA database cluster</td>
                            </tr>
                          </tbody>
                        </table>

                        <h4>How the system calculates costs</h4>
                        <ol>
                          <li>Fetch pricing from AWS, Azure, GCP (USD)</li>
                          <li>Convert to EUR</li>
                          <li>Average the 3 providers</li>
                          <li>Fallback if API fails</li>
                          <li>Map diagram → tiers</li>
                          <li>Sum totals</li>
                        </ol>

                        <h4>What the final numbers mean</h4>
                        <p>
                          <strong>Low: €150, Medium: €300, High: €900</strong>
                        </p>

                        <ul>
                          <li>Low → Minimal setup</li>
                          <li>Medium → Typical production</li>
                          <li>High → Enterprise-grade</li>
                        </ul>
                      </div>
                    ) : item.answer === "special:image-import" ? (
                      <div className="faq-special">
                        <p>
                          Yes. ArchiFlow allows you to upload an image of an architecture diagram,
                          and the AI will analyze and reconstruct it into an editable canvas.
                        </p>

                        <h4>How it works</h4>
                        <ol>
                          <li>Upload your diagram image through the chatbot</li>
                          <li>
                            The AI analyzes the structure, components, and relationships
                          </li>
                          <li>
                            The system validates the architecture using backend rules
                          </li>
                          <li>
                            A fully editable version of the diagram is generated on the canvas
                          </li>
                        </ol>

                        <h4>What you can do after import</h4>
                        <ul>
                          <li>Modify components and connections</li>
                          <li>Run validation checks</li>
                          <li>Estimate costs</li>
                          <li>Continue building from where you left off</li>
                        </ul>

                        <p>
                          This is especially useful if you have an existing or partially completed
                          architecture and want to continue working on it without rebuilding it
                          manually.
                        </p>
                      </div>
                    ) : (
                      item.answer
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
