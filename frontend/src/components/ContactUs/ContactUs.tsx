import React, { useState } from "react";

const ContactUs = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    message: ""
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    console.log("Sending message:", form);

    alert("Message sent successfully!");

    setForm({
      name: "",
      email: "",
      message: ""
    });
  };

  return (
    <div style={{ padding: "40px", maxWidth: "800px", margin: "auto" }}>
      <h1>Contact Us</h1>

      <form onSubmit={handleSubmit} style={{ marginBottom: "40px" }}>
        <input
          type="text"
          name="name"
          placeholder="Your Name"
          value={form.name}
          onChange={handleChange}
          required
          style={{ display: "block", marginBottom: "10px", width: "100%", padding: "10px" }}
        />

        <input
          type="email"
          name="email"
          placeholder="Your Email"
          value={form.email}
          onChange={handleChange}
          required
          style={{ display: "block", marginBottom: "10px", width: "100%", padding: "10px" }}
        />

        <textarea
          name="message"
          placeholder="Your Message"
          value={form.message}
          onChange={handleChange}
          required
          style={{ display: "block", marginBottom: "10px", width: "100%", padding: "10px", height: "120px" }}
        />

        <button type="submit">Send Message</button>
      </form>

      <section style={{ marginBottom: "30px" }}>
        <h2>About Us</h2>
        <p>
          We help businesses and developers build scalable digital solutions.
          Our team focuses on delivering innovative products and expert support
          to help our clients succeed.
        </p>
      </section>

      <section>
        <h2>Follow Us</h2>
        <ul>
          <li><a href="https://linkedin.com" target="_blank" rel="noreferrer">LinkedIn</a></li>
          <li><a href="https://twitter.com" target="_blank" rel="noreferrer">Twitter</a></li>
          <li><a href="https://github.com" target="_blank" rel="noreferrer">GitHub</a></li>
        </ul>
      </section>
    </div>
  );
};

export default ContactUs;