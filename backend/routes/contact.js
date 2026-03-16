// const express = require("express");
// const nodemailer = require("nodemailer");

// const router = express.Router();

// router.post("/", async (req, res) => {
//   try {
//     const { fullName, workEmail, companyName, message } = req.body;

//     if (!fullName || !workEmail || !companyName || !message) {
//       return res.status(400).json({
//         success: false,
//         error: "All fields are required",
//       });
//     }

//     const transporter = nodemailer.createTransport({
//       service: "gmail",
//       auth: {
//         user: process.env.EMAIL_USER,
//         pass: process.env.EMAIL_PASS,
//       },
//     });

//     const mailOptions = {
//       from: `"Contact Form" <${process.env.EMAIL_USER}>`,
//       to: process.env.COMPANY_EMAIL,
//       subject: "New Contact Form Message",
//       html: `
//         <h2>New Contact Request</h2>

//         <p><strong>Full Name:</strong> ${fullName}</p>
//         <p><strong>Work Email:</strong> ${workEmail}</p>
//         <p><strong>Company Name:</strong> ${companyName}</p>

//         <p><strong>Message:</strong></p>
//         <p>${message}</p>
//       `,
//     };

//     await transporter.sendMail(mailOptions);

//     res.json({
//       success: true,
//       message: "Message sent successfully",
//     });
//   } catch (error) {
//     console.error("Contact email error:", error);

//     res.status(500).json({
//       success: false,
//       error: "Failed to send message",
//     });
//   }
// });

// module.exports = router;

const express = require("express");
const router = express.Router();
const nodemailer = require("nodemailer");
require("dotenv").config();
// POST /api/contact
router.post("/", async (req, res) => {
  const { fullName, workEmail, companyName, message } = req.body;

  if (!workEmail || !message) {
    return res.status(400).json({ success: false, error: "Email and message are required." });
  }

  try {
    // Setup your email transporter
    const transporter = nodemailer.createTransport({
      service: "gmail", // or another email service
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // Emailoption
    const mailOptions = {
      from: workEmail,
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
