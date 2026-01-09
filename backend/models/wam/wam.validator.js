// backend/modules/wam/wam.validator.js

const { WAM_NODE_TYPES, WAM_EDGE_TYPES } = require("./wam.types");

/**
 * Diagram format:
 * {
 *   nodes: [{ id, type, name? }],
 *   edges: [{ id?, type, from, to }]
 * }
 */

function validateDiagram(diagram) {
  const errors = [];

  // Check input is a proper object
  if (!diagram || typeof diagram !== "object") {
    return { valid: false, errors: ["Diagram must be an object."] };
  }

  // Normalize nodes and edges arrays
  const nodes = Array.isArray(diagram.nodes) ? diagram.nodes : [];
  const edges = Array.isArray(diagram.edges) ? diagram.edges : [];

  // Build node lookup
  const nodeById = new Map();
  for (const n of nodes) {
    if (!n?.id || typeof n.id !== "string") {
      errors.push("Each node must have a string id.");
      continue;
    }

    if (!WAM_NODE_TYPES.includes(n.type)) {
      errors.push(`Node "${n.id}" has invalid type "${n.type}".`);
      continue;
    }

    if (nodeById.has(n.id)) {
      errors.push(`Duplicate node id "${n.id}". Node ids must be unique.`);
      continue;
    }

    nodeById.set(n.id, n);
  }

  // Validate edges structure
  for (const e of edges) {
    if (!e || typeof e !== "object") {
      errors.push("Each edge must be an object.");
      continue;
    }

    if (!e.type || !WAM_EDGE_TYPES.includes(e.type)) {
      errors.push(`Edge has invalid type "${e?.type}".`);
      // still check from/to
    }

    if (!e.from || !e.to) {
      errors.push("Each edge must have 'from' and 'to'.");
      continue;
    }

    if (e.from === e.to) {
      errors.push(`Edge "${e.type}" cannot connect a node to itself ("${e.from}").`);
    }

    if (!nodeById.has(e.from)) errors.push(`Edge from unknown node "${e.from}".`);
    if (!nodeById.has(e.to)) errors.push(`Edge to unknown node "${e.to}".`);
  }

  // -----------------------------
  // Structural completeness rules
  // -----------------------------

  // Require at least one Realm
  const realmIds = [];
  for (const n of nodes) {
    if (n?.type === "Realm" && typeof n.id === "string") realmIds.push(n.id);
  }
  if (realmIds.length === 0) {
    errors.push("Diagram must contain at least one Realm.");
  }

  // Every non-Realm node must be contained in a Realm via Contains edge
  const containedNodeIds = new Set();
  for (const e of edges) {
    if (e?.type !== "Contains" || !e.from || !e.to) continue;
    const from = nodeById.get(e.from);
    if (from?.type === "Realm") containedNodeIds.add(e.to);
  }

  for (const n of nodes) {
    if (!n?.id || typeof n.id !== "string") continue;
    if (n.type === "Realm") continue;

    if (!containedNodeIds.has(n.id)) {
      errors.push(
        `Node "${n.id}" (${n.type}) must be contained in a Realm using a Contains edge.`
      );
    }
  }

  // -----------------------------
  // Rule checks (WAM + WAM-AI)
  // -----------------------------

  // Treat AI variants as equivalent categories
  const isApplicationLike = (t) => t === "Application" || t === "AIApplication";
  const isServiceLike = (t) => t === "Service" || t === "AIService";

  // "Data-like" targets (storage)
  const isDataLike = (t) => t === "DataUnit" || t === "Dataset";

  // "Process-like" targets (compute)
  const isProcessLike = (t) => t === "ProcessingUnit" || t === "AIProcess";

  // Legacy targets can be data or processing (including AIProcess)
  const isLegacyTarget = (t) => isDataLike(t) || isProcessLike(t);

  // Legacy sources: app-like or service-like
  const isLegacySource = (t) => isApplicationLike(t) || isServiceLike(t);

  for (const e of edges) {
    if (!e?.from || !e?.to) continue;

    const from = nodeById.get(e.from);
    const to = nodeById.get(e.to);
    if (!from || !to) continue;

    // Identity Provider: No use edges (strict: no edges at all)
    if (from.type === "IdentityProvider" || to.type === "IdentityProvider") {
      errors.push(
        `IdentityProvider must not have edges (got ${e.type}: ${from.type} -> ${to.type}).`
      );
      continue;
    }

    // Trust: only Realm -> Realm
    if (e.type === "Trust") {
      if (!(from.type === "Realm" && to.type === "Realm")) {
        errors.push(`Trust must be Realm -> Realm (got ${from.type} -> ${to.type}).`);
      }
    }

    // Invocation:
    // - Application-like -> Service-like
    // - Service-like -> Service-like
    if (e.type === "Invocation") {
      const ok =
        (isApplicationLike(from.type) && isServiceLike(to.type)) ||
        (isServiceLike(from.type) && isServiceLike(to.type));

      if (!ok) {
        errors.push(
          `Invocation must be Application/AIApplication->Service/AIService or Service/AIService->Service/AIService (got ${from.type} -> ${to.type}).`
        );
      }
    }

    // Legacy:
    // - Application-like or Service-like -> Data-like or Process-like
    if (e.type === "Legacy") {
      if (!(isLegacySource(from.type) && isLegacyTarget(to.type))) {
        errors.push(
          `Legacy must be Application/AIApplication/Service/AIService -> DataUnit/Dataset/ProcessingUnit/AIProcess (got ${from.type} -> ${to.type}).`
        );
      }
    }

    // Contains:
    // UPDATED: allow Realm -> ANY WAM node type INCLUDING Realm (nested security realms)
    if (e.type === "Contains") {
      const toAllowed = WAM_NODE_TYPES.includes(to.type); // includes Realm now
      if (!(from.type === "Realm" && toAllowed)) {
        errors.push(`Contains must be Realm -> element (got ${from.type} -> ${to.type}).`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

module.exports = { validateDiagram };
