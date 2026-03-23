import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import "./ContactUs.css";

// ─── Types ────────────────────────────────────────────────────────────────────
interface FormState {
  name: string;
  email: string;
  company: string;
  message: string;
}

// ─── SVG Icons ────────────────────────────────────────────────────────────────
const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const WebsiteIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    width="20"
    height="20"
  >
    <circle cx="12" cy="12" r="10" />
    <path strokeLinecap="round" d="M2 12h20" />
    <path
      strokeLinecap="round"
      d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"
    />
  </svg>
);

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
  </svg>
);

const MailIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    width="22"
    height="22"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
    />
  </svg>
);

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
// ─── ContactUs Page ───────────────────────────────────────────────────────────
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

  const socialLinks = [
    { icon: <LinkedInIcon />, label: "LinkedIn", href: "https://linkedin.com" },
    {
      icon: <WebsiteIcon />,
      label: "Our Website",
      href: "https://marxdev.vercel.app/",
    },
    {
      icon: <InstagramIcon />,
      label: "Instagram",
      href: "https://instagram.com",
    },
  ];

  const pillars = [
    "AI-powered assistant for guided architecture and modeling",
    "Validated diagrams that ensure structural correctness",
    "Seamless third-party integrations with GitHub and Confluence",
    "Multiple export options for documentation and collaboration",
  ];

  const stats = [
    { val: "AI", label: "Architecture Assistant" },
    { val: "100%", label: "Validated Diagrams" },
    { val: "2+", label: "Third-Party Integrations" },
    { val: "5+", label: "Export Formats Available" },
  ];

  return (
    <div className="contact-page">
      <div className="contact-page__grid-bg" />
      <div className="contact-page__glow" />

      <div className="contact-page__content">
        {/* ── Header ── */}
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

        {/* ── Two-column layout ── */}
        <div className="contact-grid">
          {/* ── LEFT: About + Socials ── */}
          <aside className="contact-aside">
            {/* About card */}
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
                maintaining technical accuracy. By combining intelligent
                automation with intuitive modeling tools, we make it easier to
                design scalable systems and keep everyone aligned.
                <br />
                Built for developers, architects, and product teams, the
                platform bridges the gap between concept, documentation, and
                implementation.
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

            {/* Socials card */}
            <div className="contact-card">
              <p className="socials-card__label">Find us online</p>
              <div className="socials-card__links">
                {socialLinks.map(({ icon, label, href }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="socials-card__link"
                  >
                    <span className="socials-card__link-icon">{icon}</span>
                    <span className="socials-card__link-name">{label}</span>
                  </a>
                ))}
              </div>
              <div className="socials-card__direct-email">
                <MailIcon />
                <a
                  href="mailto:marxdev09111@gmail.com"
                  className="socials-card__email-link"
                >
                  marxdev09111@gmail.com
                </a>
              </div>
            </div>
          </aside>

          {/* ── RIGHT: Form ── */}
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

        {/* ── Stats bar ── */}
        <div className="contact-stats-bar">
          {stats.map(({ val, label }) => (
            <div key={label} className="contact-stats-bar__item">
              <span className="contact-stats-bar__value">{val}</span>
              <span className="contact-stats-bar__label">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ContactUs;
