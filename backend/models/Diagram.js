const mongoose = require("mongoose");

const DiagramSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, default: "" },
  type: { type: String, default: "Architecture Diagram" },
  tags: [String],
  diagramData: { type: mongoose.Schema.Types.Mixed, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Diagram", DiagramSchema);
