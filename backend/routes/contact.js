const express = require("express");
const router = express.Router();
const nodemailer = require("nodemailer");
require("dotenv").config();
// POST /api/contact
router.post("/", async (req, res) => {
  const { fullName, workEmail, companyName, message } = req.body;

  if (!workEmail || !message) {
    return res
      .status(400)
      .json({ success: false, error: "Email and message are required." });
  }

  try {
    // Setup your email transporter
    const transporter = nodemailer.createTransport({
      service: "gmail", // or another email service
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // Emailoption
    const mailOptions = {
      from: process.env.EMAIL_USER,
      replyTo: workEmail,
      to: process.env.EMAIL_USER, // your company email
      subject: `New ContactUs Message from ${fullName || "Anonymous"}`,
      text: `Name: ${fullName || "N/A"}\nEmail: ${workEmail}\nCompany: ${companyName || "N/A"}\n\nMessage:\n${message}`,
    };

    await transporter.sendMail(mailOptions);

    res.json({ success: true });
  } catch (err) {
    console.error("Error sending email:", err);
    res.status(500).json({ success: false, error: "Failed to send email." });
  }
});

module.exports = router;
