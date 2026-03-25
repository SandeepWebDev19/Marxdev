import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import "./ContactUs.css";

// ─── Types ──────────────────────
interface FormState {
  name: string;
  email: string;
  company: string;
  message: string;
}

const ArrowRightIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    width="18"
    height="18"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
    />
  </svg>
);

const CheckIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    width="16"
    height="16"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M4.5 12.75l6 6 9-13.5"
    />
  </svg>
);

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const ContactUs = () => {
  const [form, setForm] = useState<FormState>({
    name: "",
    email: "",
    company: "",
    message: "",
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.MouseEvent) => {
    e.preventDefault();

    if (!form.email || !form.message) {
      toast.error("Please fill in your email and message.");
      return;
    }

    try {
      setSending(true);

      const res = await axios.post(`${API_BASE}/api/contact`, {
        fullName: form.name,
        workEmail: form.email,
        companyName: form.company,
        message: form.message,
      });

      if (res.data.success) {
        setSent(true);
        toast.success("Message sent successfully!");
        setForm({ name: "", email: "", company: "", message: "" });
      } else {
        toast.error(res.data.error || "Failed to send message.");
      }
    } catch (err: any) {
      console.error("Contact form error:", err);
      toast.error(err.response?.data?.error || "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  const pillars = [
    "AI-powered assistant for guided architecture and modeling",
    "Validated diagrams that ensure structural correctness",
    "Seamless third-party integrations with GitHub and Confluence",
    "Multiple export options for documentation and collaboration",
  ];

  return (
    <div className="contact-page">
      <div className="contact-page__grid-bg" />
      <div className="contact-page__glow" />

      <div className="contact-page__content">
        <header className="contact-header">
          <span className="contact-header__badge">Expert Talk</span>
          <h1 className="contact-header__title">
            Let&apos;s Build Something <br />
            <span className="contact-header__title--gradient">
              Extraordinary Together
            </span>
          </h1>
          <p className="contact-header__subtitle">
            Whether you have a bold idea, a technical challenge, or just want to
            explore what&apos;s possible — our team is ready to talk.
          </p>
        </header>

        <div className="contact-grid">
          <aside className="contact-aside">
            <div className="contact-card">
              <h2 className="about-card__title">About Us</h2>
              <p className="about-card__text">
                We are building a modern WAM-based platform designed to simplify
                how teams plan, visualize, and build complex applications. Our
                goal is to transform scattered ideas and technical requirements
                into clear, structured diagrams and documentation that
                development teams can immediately act on.
              </p>
              <p className="about-card__text">
                From early architecture discussions to finalized system
                diagrams, our platform helps teams collaborate efficiently while
                maintaining technical accuracy. Built for developers,
                architects, and product teams, the platform bridges the gap
                between concept, documentation, and implementation.
              </p>
              <ul className="about-card__pillars">
                {pillars.map((p) => (
                  <li key={p} className="about-card__pillar-item">
                    <span className="about-card__check-circle">
                      <CheckIcon />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          <div className="form-card">
            {sent ? (
              <div className="form-card__success">
                <div className="form-card__success-icon">✓</div>
                <h3 className="form-card__success-title">Message Received!</h3>
                <p className="form-card__success-text">
                  Thanks for reaching out. One of our experts will get back to
                  you within 24 hours.
                </p>
                <button
                  className="form-card__reset-btn"
                  onClick={() => {
                    setSent(false);
                    setForm({ name: "", email: "", company: "", message: "" });
                  }}
                >
                  Send another message
                </button>
              </div>
            ) : (
              <>
                <h2 className="form-card__title">Start the conversation</h2>
                <p className="form-card__subtitle">
                  Fill in the details and an expert will reach out shortly.
                </p>

                <div className="form-card__fields-grid">
                  <div className="form-card__field-group">
                    <label className="form-card__label">Full Name</label>
                    <input
                      className="form-card__input"
                      name="name"
                      type="text"
                      placeholder="Jane Smith"
                      value={form.name}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="form-card__field-group">
                    <label className="form-card__label">Work Email *</label>
                    <input
                      className="form-card__input"
                      name="email"
                      type="email"
                      placeholder="jane@company.com"
                      value={form.email}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="form-card__field-group">
                    <label className="form-card__label">Company</label>
                    <input
                      className="form-card__input"
                      name="company"
                      type="text"
                      placeholder="Acme Inc."
                      value={form.company}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="form-card__field-group">
                  <label className="form-card__label">Message *</label>
                  <textarea
                    className="form-card__textarea"
                    name="message"
                    placeholder="Tell us about your project, challenge, or idea..."
                    value={form.message}
                    onChange={handleChange}
                    rows={5}
                  />
                </div>

                <button
                  className="form-card__submit-btn"
                  onClick={handleSubmit}
                  disabled={sending || !form.email || !form.message}
                >
                  {sending ? (
                    <>
                      <span className="form-card__spinner" />
                      Sending…
                    </>
                  ) : (
                    <>
                      Send Message <ArrowRightIcon />
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactUs;
