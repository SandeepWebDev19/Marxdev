// backend/routes/costEstimate.js

const express = require("express");
const router = express.Router();
const { parseDiagram } = require("../common/diagramParser");
const { estimateCost } = require("../common/costEstimator");
const pricingReference = require("../common/pricingReference.json");

/**
 * POST /estimate
 * Takes a JSON-LD diagram and returns a cost breakdown.
 */
router.post("/estimate", async (req, res) => {
  try {
    let diagram = req.body?.diagram;

    // Handle empty request body
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        error: "Missing or invalid diagram. Expected a JSON-LD object with @context and @graph.",
      });
    }

    // Handle stringified JSON
    if (typeof diagram === "string") {
      try {
        diagram = JSON.parse(diagram);
      } catch (parseErr) {
        return res.status(400).json({
          success: false,
          error: "Missing or invalid diagram. Expected a JSON-LD object with @context and @graph.",
        });
      }
    }

    // Validate diagram exists and has @graph
    if (!diagram || typeof diagram !== "object" || !diagram["@graph"]) {
      return res.status(400).json({
        success: false,
        error: "Missing or invalid diagram. Expected a JSON-LD object with @context and @graph.",
      });
    }

    // Parse the diagram
    let parsedResult;
    try {
      parsedResult = parseDiagram(diagram);
    } catch (parseErr) {
      return res.status(400).json({
        success: false,
        error: `Failed to parse diagram: ${parseErr.message}`,
      });
    }

    // Estimate costs
    let costResult;
    try {
      costResult = estimateCost(parsedResult, pricingReference);
    } catch (estimateErr) {
      return res.status(500).json({
        success: false,
        error: `Failed to estimate cost: ${estimateErr.message}`,
      });
    }

    // Check if estimateCost returned errors
    if (costResult.errors && costResult.errors.length > 0) {
      return res.status(500).json({
        success: false,
        error: `Failed to estimate cost: ${costResult.errors.join(", ")}`,
      });
    }

    return res.json({
      success: true,
      data: {
        totalEstimate: costResult.totalEstimate,
        componentBreakdown: costResult.componentBreakdown,
        connectionBreakdown: costResult.connectionBreakdown,
        modifierBreakdown: costResult.modifierBreakdown,
        metadata: costResult.metadata,
      },
    });
  } catch (err) {
    console.error("Cost estimate error:", err?.message || err);
    return res.status(500).json({
      success: false,
      error: `Failed to estimate cost: ${err?.message || "Unknown error"}`,
    });
  }
});

/**
 * GET /pricing
 * Returns the current pricing reference for frontend display.
 */
router.get("/pricing", (req, res) => {
  return res.json({
    success: true,
    data: pricingReference,
  });
});

module.exports = router;
