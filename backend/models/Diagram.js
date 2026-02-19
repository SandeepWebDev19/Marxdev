const mongoose = require('mongoose');

const DiagramSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  type: { type: String, default: 'Architecture Diagram' },
  layout: { type: String, default: 'Hierarchical' },
  tags: [String],
  diagramData: {
    version: Number,
    exportedAt: Date,
    nodes: mongoose.Schema.Types.Mixed,
    edges: mongoose.Schema.Types.Mixed
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Diagram', DiagramSchema);