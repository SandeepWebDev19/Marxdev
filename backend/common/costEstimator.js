/**
 * Cost estimation utility for WAM diagrams.
 * Takes parsed diagram output and pricing reference to produce cost breakdowns.
 */

const FALLBACK_TIER_COSTS = { low: 10, medium: 50, high: 200 };

/**
 * Rounds a number to 2 decimal places
 * @param {number} value - The value to round
 * @returns {number} - Rounded value
 */
function round(value) {
  return Math.round(value * 100) / 100;
}

/**
 * Gets tier costs for a component type from the pricing reference
 * @param {string} type - Component type (e.g., "service", "application")
 * @param {Object} pricingReference - The pricing reference object
 * @returns {Object} - { tierCosts, warnings, modifiers }
 */
function getComponentPricing(type, pricingReference) {
  const componentPricing = pricingReference.components[type];
  const warnings = [];

  if (!componentPricing) {
    warnings.push(`Unknown component type "${type}", using fallback pricing`);
    return {
      tierCosts: { ...FALLBACK_TIER_COSTS },
      modifiers: {},
      warnings,
    };
  }

  const tierCosts = {
    low: componentPricing.tiers.low.cost,
    medium: componentPricing.tiers.medium.cost,
    high: componentPricing.tiers.high.cost,
  };

  return {
    tierCosts,
    modifiers: componentPricing.modifiers || {},
    warnings,
  };
}

/**
 * Applies component modifiers to tier costs
 * @param {Object} tierCosts - Base tier costs { low, medium, high }
 * @param {Object} componentProperties - Properties from the parsed component
 * @param {Object} modifiers - Modifiers from pricing reference
 * @returns {Object} - { adjustedCosts, appliedModifiers }
 */
function applyComponentModifiers(tierCosts, componentProperties, modifiers) {
  const appliedModifiers = [];
  let multiplier = 1.0;

  for (const [modifierKey, modifierValues] of Object.entries(modifiers)) {
    const propertyValue = componentProperties[modifierKey];
    if (propertyValue && modifierValues[propertyValue] !== undefined) {
      const modValue = modifierValues[propertyValue];
      multiplier *= modValue;
      appliedModifiers.push(`${modifierKey}:${propertyValue} (${modValue}x)`);
    }
  }

  const adjustedCosts = {
    low: round(tierCosts.low * multiplier),
    medium: round(tierCosts.medium * multiplier),
    high: round(tierCosts.high * multiplier),
  };

  return { adjustedCosts, appliedModifiers };
}

/**
 * Gets cost for a connection type from the pricing reference
 * @param {string} type - Connection type (e.g., "invocation", "trust")
 * @param {Object} connectionProperties - Properties from the parsed connection
 * @param {Object} pricingReference - The pricing reference object
 * @returns {Object} - { cost, warnings }
 */
function getConnectionCost(type, connectionProperties, pricingReference) {
  const connectionPricing = pricingReference.connections[type];
  const warnings = [];

  if (!connectionPricing) {
    warnings.push(`Unknown connection type "${type}", using zero cost`);
    return { cost: 0, warnings };
  }

  let cost = connectionPricing.baseCost || 0;

  // Add protocol-specific cost if applicable
  if (connectionPricing.protocolCosts && connectionProperties.protocol) {
    const protocolCost = connectionPricing.protocolCosts[connectionProperties.protocol];
    if (protocolCost !== undefined) {
      cost += protocolCost;
    }
  }

  return { cost: round(cost), warnings };
}

/**
 * Computes diagram-wide modifiers
 * @param {Object} parsedDiagram - Parsed diagram from diagramParser
 * @param {Object} pricingReference - The pricing reference object
 * @returns {Array} - Array of modifier breakdown objects
 */
function computeModifiers(parsedDiagram, pricingReference) {
  const modifierBreakdown = [];
  const { summary, components, connections } = parsedDiagram;
  const modifierPricing = pricingReference.modifiers;

  // Encryption modifier
  const hasEncryption = summary.hasEncryption;
  const encryptedCount = connections.filter(
    (c) => c.properties.encrypted === true || c.properties.encrypted === "true"
  ).length;

  modifierBreakdown.push({
    modifier: "encryption",
    applied: hasEncryption,
    cost: hasEncryption ? modifierPricing.encryption.cost : 0,
    reason: hasEncryption
      ? `TLS detected on ${encryptedCount} connection${encryptedCount !== 1 ? "s" : ""}`
      : "No encrypted connections detected",
  });

  // Public-facing modifier
  const hasPublicFacing = summary.hasPublicFacing;
  const publicFacingCount = components.filter(
    (c) => c.properties.publicFacing === true || c.properties.publicFacing === "true"
  ).length;

  modifierBreakdown.push({
    modifier: "publicFacing",
    applied: hasPublicFacing,
    cost: hasPublicFacing ? modifierPricing.publicFacing.cost : 0,
    reason: hasPublicFacing
      ? `${publicFacingCount} public-facing component${publicFacingCount !== 1 ? "s" : ""} detected`
      : "No public-facing components detected",
  });

  // Cross-realm modifier
  const securityRealmCount = summary.componentCounts.securityRealm || 0;
  const trustConnections = connections.filter((c) => c.type === "trust");
  const hasCrossRealm = securityRealmCount > 1 && trustConnections.length > 0;
  const crossRealmPairs = hasCrossRealm ? trustConnections.length : 0;

  modifierBreakdown.push({
    modifier: "crossRealm",
    applied: hasCrossRealm,
    cost: hasCrossRealm ? round(modifierPricing.crossRealm.cost * crossRealmPairs) : 0,
    reason: hasCrossRealm
      ? `${crossRealmPairs} cross-realm trust connection${crossRealmPairs !== 1 ? "s" : ""} detected`
      : "No cross-realm invocations detected",
  });

  return modifierBreakdown;
}

/**
 * Main function to estimate costs for a parsed WAM diagram
 * @param {Object} parsedDiagram - Output from parseDiagram() in diagramParser.js
 * @param {Object} pricingReference - Parsed JSON from pricingReference.json
 * @returns {Object} - Cost estimation result with breakdowns
 */
function estimateCost(parsedDiagram, pricingReference) {
  const errors = [];
  const warnings = [];

  try {
    // Validate inputs
    if (!parsedDiagram) {
      throw new Error("parsedDiagram is required");
    }
    if (!pricingReference) {
      throw new Error("pricingReference is required");
    }

    const { components, connections, summary } = parsedDiagram;

    // Initialize totals
    const totalEstimate = { low: 0, medium: 0, high: 0 };
    const componentBreakdown = [];
    const connectionBreakdown = [];

    // Process components
    for (const component of components) {
      const { tierCosts, modifiers, warnings: compWarnings } = getComponentPricing(
        component.type,
        pricingReference
      );
      warnings.push(...compWarnings);

      const { adjustedCosts, appliedModifiers } = applyComponentModifiers(
        tierCosts,
        component.properties,
        modifiers
      );

      componentBreakdown.push({
        id: component.id,
        label: component.label,
        type: component.type,
        tierCosts: adjustedCosts,
        appliedModifiers,
        defaultEstimate: adjustedCosts.medium,
      });

      totalEstimate.low += adjustedCosts.low;
      totalEstimate.medium += adjustedCosts.medium;
      totalEstimate.high += adjustedCosts.high;
    }

    // Process connections
    for (const connection of connections) {
      const { cost, warnings: connWarnings } = getConnectionCost(
        connection.type,
        connection.properties,
        pricingReference
      );
      warnings.push(...connWarnings);

      connectionBreakdown.push({
        id: connection.id,
        type: connection.type,
        from: connection.from,
        to: connection.to,
        cost,
      });

      // Connection costs are the same for all tiers
      totalEstimate.low += cost;
      totalEstimate.medium += cost;
      totalEstimate.high += cost;
    }

    // Compute diagram-wide modifiers
    const modifierBreakdown = computeModifiers(parsedDiagram, pricingReference);

    // Add modifier costs to totals
    for (const modifier of modifierBreakdown) {
      totalEstimate.low += modifier.cost;
      totalEstimate.medium += modifier.cost;
      totalEstimate.high += modifier.cost;
    }

    // Round totals
    totalEstimate.low = round(totalEstimate.low);
    totalEstimate.medium = round(totalEstimate.medium);
    totalEstimate.high = round(totalEstimate.high);

    // Build result
    const result = {
      totalEstimate,
      componentBreakdown,
      connectionBreakdown,
      modifierBreakdown,
      metadata: {
        diagramComponentCount: summary.totalComponents,
        diagramConnectionCount: summary.totalConnections,
        estimatedAt: new Date().toISOString(),
        pricingVersion: pricingReference.version,
        currency: pricingReference.currency,
        billingPeriod: pricingReference.billingPeriod,
      },
    };

    // Add warnings if any
    if (warnings.length > 0) {
      result.warnings = warnings;
    }

    return result;
  } catch (error) {
    // Return partial result with errors
    return {
      totalEstimate: { low: 0, medium: 0, high: 0 },
      componentBreakdown: [],
      connectionBreakdown: [],
      modifierBreakdown: [],
      metadata: {
        diagramComponentCount: 0,
        diagramConnectionCount: 0,
        estimatedAt: new Date().toISOString(),
        pricingVersion: pricingReference?.version || "unknown",
        currency: pricingReference?.currency || "USD",
        billingPeriod: pricingReference?.billingPeriod || "monthly",
      },
      errors: [error.message],
    };
  }
}

module.exports = { estimateCost };
