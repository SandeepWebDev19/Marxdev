// backend/models/ai/ai.routes.js

const express = require("express");
const router = express.Router();
const aiService = require("./ai.service");

router.post("/chat", async (req, res) => {
  try {
    const messages = req.body?.messages;
    const context = req.body?.context;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "messages[] is required" });
    }

    const result = await aiService.chat(messages, context);
    return res.json(result);
  } catch (err) {
    console.error("AI chat error:", err?.message || err);
    return res.status(500).json({
      error: "AI chat failed",
      details: err?.message || "Unknown error",
    });
  }
});

// image -> diagram
router.post("/image", async (req, res) => {
  try {
    const imageDataUrl = req.body?.imageDataUrl;
    const userPrompt = req.body?.userPrompt ?? "";
    const context = req.body?.context;

    if (!imageDataUrl || typeof imageDataUrl !== "string") {
      return res.status(400).json({ error: "imageDataUrl (base64 data URL) is required" });
    }

    const result = await aiService.imageToDiagram(imageDataUrl, userPrompt, context);
    return res.json(result);
  } catch (err) {
    console.error("AI image error:", err?.message || err);
    return res.status(500).json({
      error: "AI image-to-diagram failed",
      details: err?.message || "Unknown error",
    });
  }
});

router.post("/repair", async (req, res) => {
  try {
    const userPrompt = req.body?.userPrompt;
    const diagram = req.body?.diagram;
    const errors = req.body?.errors;

    if (!userPrompt || typeof userPrompt !== "string") {
      return res.status(400).json({ error: "userPrompt (string) is required" });
    }

    const result = await aiService.repair(userPrompt, diagram, errors);
    return res.json(result);
  } catch (err) {
    console.error("AI repair error:", err?.message || err);
    return res.status(500).json({
      error: "AI repair failed",
      details: err?.message || "Unknown error",
    });
  }
});

module.exports = router;
