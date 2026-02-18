// backend/routes/diagrams.js - Add this to your backend

const express = require('express');
const router = express.Router();
const Diagram = require('../models/Diagram'); // Your Diagram model

// POST: Save diagram to database
router.post('/save-diagram', async (req, res) => {
  try {
    const { name, description, nodes, edges, type, layout, tags } = req.body;

    // Validate required fields
    if (!name) {
      return res.status(400).json({ error: 'Diagram name is required' });
    }

    if (!nodes || nodes.length === 0) {
      return res.status(400).json({ error: 'Diagram must have at least one element' });
    }

    // Create diagram object
    const newDiagram = new Diagram({
      name,
      description: description || '',
      type: type || 'Architecture Diagram',
      layout: layout || 'Hierarchical',
      tags: tags || [],
      diagramData: {
        version: 1,
        exportedAt: new Date().toISOString(),
        nodes: nodes,
        edges: edges || []
      },
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // Save to database
    const savedDiagram = await newDiagram.save();

    // Return success
    res.status(201).json({
      success: true,
      message: `Diagram "${name}" saved successfully!`,
      diagram: savedDiagram
    });

  } catch (error) {
    console.error('Error saving diagram:', error);
    res.status(500).json({ 
      error: 'Failed to save diagram',
      details: error.message 
    });
  }
});

// GET: Retrieve all diagrams
router.get('/diagrams', async (req, res) => {
  try {
    const diagrams = await Diagram.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      diagrams: diagrams
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch diagrams' });
  }
});

// GET: Retrieve single diagram by ID
router.get('/diagrams/:id', async (req, res) => {
  try {
    const diagram = await Diagram.findById(req.params.id);
    if (!diagram) {
      return res.status(404).json({ error: 'Diagram not found' });
    }
    res.status(200).json({
      success: true,
      diagram: diagram
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch diagram' });
  }
});

module.exports = router;

