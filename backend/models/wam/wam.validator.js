// // backend/modules/wam/wam.validator.js

// const { WAM_NODE_TYPES, WAM_EDGE_TYPES } = require("./wam.types");

// /**
//  * Diagram format:
//  * {
//  *   nodes: [{ id, type, name? }],
//  *   edges: [{ id?, type, from, to }]
//  * }
//  */

// function validateDiagram(diagram) {
//   const errors = [];

//   // Check input is a proper object
//   if (!diagram || typeof diagram !== "object") {
//     return { valid: false, errors: ["Diagram must be an object."] };
//   }

//   // Normalize nodes and edges arrays
//   const nodes = Array.isArray(diagram.nodes) ? diagram.nodes : [];
//   const edges = Array.isArray(diagram.edges) ? diagram.edges : [];

//   // Build node lookup
//   const nodeById = new Map();
//   for (const n of nodes) {
//     if (!n?.id || typeof n.id !== "string") {
//       errors.push("Each node must have a string id.");
//       continue;
//     }

//     if (!WAM_NODE_TYPES.includes(n.type)) {
//       errors.push(`Node "${n.id}" has invalid type "${n.type}".`);
//       continue;
//     }

//     if (nodeById.has(n.id)) {
//       errors.push(`Duplicate node id "${n.id}". Node ids must be unique.`);
//       continue;
//     }

//     nodeById.set(n.id, n);
//   }

//   // Validate edges structure
//   for (const e of edges) {
//     if (!e || typeof e !== "object") {
//       errors.push("Each edge must be an object.");
//       continue;
//     }

//     if (!e.type || !WAM_EDGE_TYPES.includes(e.type)) {
//       errors.push(`Edge has invalid type "${e?.type}".`);
//       // still check from/to
//     }

//     if (!e.from || !e.to) {
//       errors.push("Each edge must have 'from' and 'to'.");
//       continue;
//     }

//     if (e.from === e.to) {
//       errors.push(`Edge "${e.type}" cannot connect a node to itself ("${e.from}").`);
//     }

//     if (!nodeById.has(e.from)) errors.push(`Edge from unknown node "${e.from}".`);
//     if (!nodeById.has(e.to)) errors.push(`Edge to unknown node "${e.to}".`);
//   }

//   // -----------------------------
//   // Structural completeness rules
//   // -----------------------------

//   // Require at least one Realm
//   const realmIds = [];
//   for (const n of nodes) {
//     if (n?.type === "Realm" && typeof n.id === "string") realmIds.push(n.id);
//   }
//   if (realmIds.length === 0) {
//     errors.push("Diagram must contain at least one Realm.");
//   }

//   // Every non-Realm node must be contained in a Realm via Contains edge
//   const containedNodeIds = new Set();
//   for (const e of edges) {
//     if (e?.type !== "Contains" || !e.from || !e.to) continue;
//     const from = nodeById.get(e.from);
//     if (from?.type === "Realm") containedNodeIds.add(e.to);
//   }

//   for (const n of nodes) {
//     if (!n?.id || typeof n.id !== "string") continue;
//     if (n.type === "Realm") continue;

//     if (!containedNodeIds.has(n.id)) {
//       errors.push(
//         `Node "${n.id}" (${n.type}) must be contained in a Realm using a Contains edge.`
//       );
//     }
//   }

//   // -----------------------------
//   // Rule checks (WAM + WAM-AI)
//   // -----------------------------

//   // Treat AI variants as equivalent categories
//   const isApplicationLike = (t) => t === "Application" || t === "AIApplication";
//   const isServiceLike = (t) => t === "Service" || t === "AIService";

//   // "Data-like" targets (storage)
//   const isDataLike = (t) => t === "DataUnit" || t === "Dataset";

//   // "Process-like" targets (compute)
//   const isProcessLike = (t) => t === "ProcessingUnit" || t === "AIProcess";

//   // Legacy targets can be data or processing (including AIProcess)
//   const isLegacyTarget = (t) => isDataLike(t) || isProcessLike(t);

//   // Legacy sources: app-like or service-like
//   const isLegacySource = (t) => isApplicationLike(t) || isServiceLike(t);

//   for (const e of edges) {
//     if (!e?.from || !e?.to) continue;

//     const from = nodeById.get(e.from);
//     const to = nodeById.get(e.to);
//     if (!from || !to) continue;

//     // Identity Provider: No use edges (strict: no edges at all)
//     if (from.type === "IdentityProvider" || to.type === "IdentityProvider") {
//       errors.push(
//         `IdentityProvider must not have edges (got ${e.type}: ${from.type} -> ${to.type}).`
//       );
//       continue;
//     }

//     // Trust: only Realm -> Realm
//     if (e.type === "Trust") {
//       if (!(from.type === "Realm" && to.type === "Realm")) {
//         errors.push(`Trust must be Realm -> Realm (got ${from.type} -> ${to.type}).`);
//       }
//     }

//     // Invocation:
//     // - Application-like -> Service-like
//     // - Service-like -> Service-like
//     if (e.type === "Invocation") {
//       const ok =
//         (isApplicationLike(from.type) && isServiceLike(to.type)) ||
//         (isServiceLike(from.type) && isServiceLike(to.type));

//       if (!ok) {
//         errors.push(
//           `Invocation must be Application/AIApplication->Service/AIService or Service/AIService->Service/AIService (got ${from.type} -> ${to.type}).`
//         );
//       }
//     }

//     // Legacy:
//     // - Application-like or Service-like -> Data-like or Process-like
//     if (e.type === "Legacy") {
//       if (!(isLegacySource(from.type) && isLegacyTarget(to.type))) {
//         errors.push(
//           `Legacy must be Application/AIApplication/Service/AIService -> DataUnit/Dataset/ProcessingUnit/AIProcess (got ${from.type} -> ${to.type}).`
//         );
//       }
//     }

//     // Contains:
//     // UPDATED: allow Realm -> ANY WAM node type INCLUDING Realm (nested security realms)
//     if (e.type === "Contains") {
//       const toAllowed = WAM_NODE_TYPES.includes(to.type); // includes Realm now
//       if (!(from.type === "Realm" && toAllowed)) {
//         errors.push(`Contains must be Realm -> element (got ${from.type} -> ${to.type}).`);
//       }
//     }
//   }

//   return { valid: errors.length === 0, errors };
// }

// module.exports = { validateDiagram };

// backend/modules/wam/wam.validator.js

const { WAM_NODE_TYPES, WAM_EDGE_TYPES } = require("./wam.types");

/**
 * Diagram format:
 * {
 *   nodes: [{ id, type, name? }],  // type may come from AI and be inconsistent
 *   edges: [{ id?, type, from, to }]
 * }
 */

// -------------------------
// Canonicalization helpers
// -------------------------

function pickExisting(preferred, fallback) {
  return WAM_NODE_TYPES.includes(preferred) ? preferred : fallback;
}

function pickExistingEdge(preferred, fallback) {
  return WAM_EDGE_TYPES.includes(preferred) ? preferred : fallback;
}

function lower(s) {
  return (s ?? "").toString().trim().toLowerCase();
}

// Build case-insensitive lookup of allowed types
const NODE_BY_LOWER = new Map(WAM_NODE_TYPES.map((t) => [lower(t), t]));
const EDGE_BY_LOWER = new Map(WAM_EDGE_TYPES.map((t) => [lower(t), t]));

// Resolve what your project uses as canonical names
const CANON_REALM = pickExisting("securityRealm", "Realm");
const CANON_IDP = pickExisting("identityProvider", "IdentityProvider");
const CANON_DATASET = pickExisting("dataset", "Dataset");
const CANON_DATAPROVIDER = pickExisting("dataProvider", "DataProvider");
const CANON_PROCESS = pickExisting("processUnit", "ProcessingUnit");
const CANON_AIPROCESS = pickExisting("aiProcess", "AIProcess");
const CANON_APP = pickExisting("application", "Application");
const CANON_AIAPP = pickExisting("aiApplication", "AIApplication");
const CANON_SERVICE = pickExisting("service", "Service");
const CANON_AISERVICE = pickExisting("aiService", "AIService");

// Edge canonical names
const CANON_TRUST = pickExistingEdge("trust", "Trust");
const CANON_INVOCATION = pickExistingEdge("invocation", "Invocation");
const CANON_LEGACY = pickExistingEdge("legacy", "Legacy");
const CANON_CONTAINS = pickExistingEdge("contains", "Contains");

// AI synonym / typo normalization for node types
function canonicalizeNodeType(rawType) {
  const raw = (rawType ?? "").toString().trim();
  const k = lower(raw);

  // 1) If it's already an allowed type (case-insensitive), use the canonical value from WAM_NODE_TYPES
  if (NODE_BY_LOWER.has(k)) return NODE_BY_LOWER.get(k);

  // 2) Handle common AI typos/synonyms
  // Realm / Security Realm (including typo "Relam")
  if (
    k === "relam" ||
    k === "realm" ||
    k === "securityrealm" ||
    k === "security realm" ||
    k.includes("security realm")
  ) {
    return CANON_REALM;
  }

  // DataUnit / Database → Dataset
  if (
    k === "dataunit" ||
    k === "data unit" ||
    k.includes("data unit") ||
    k === "database" ||
    k === "db" ||
    k.includes("database")
  ) {
    return CANON_DATASET;
  }

  // Data Provider synonyms
  if (
    k === "dataprovider" ||
    k === "data provider" ||
    k.includes("data provider")
  ) {
    return CANON_DATAPROVIDER;
  }

  // Identity Provider synonyms
  if (
    k === "idp" ||
    k.includes("identity provider") ||
    k.includes("identity")
  ) {
    return CANON_IDP;
  }

  // Service / Application / Process hints (fallbacks)
  if (k.includes("service"))
    return k.includes("ai") ? CANON_AISERVICE : CANON_SERVICE;
  if (k.includes("application") || k.includes("portal") || k === "app")
    return k.includes("ai") ? CANON_AIAPP : CANON_APP;
  if (k.includes("process") || k.includes("processing"))
    return k.includes("ai") ? CANON_AIPROCESS : CANON_PROCESS;

  // 3) Unknown → return null (validator will error)
  return null;
}

// AI normalization for edge types
function canonicalizeEdgeType(rawType) {
  const raw = (rawType ?? "").toString().trim();
  const k = lower(raw);

  if (EDGE_BY_LOWER.has(k)) return EDGE_BY_LOWER.get(k);

  // Common case differences / synonyms
  if (k === "trust") return CANON_TRUST;
  if (k === "invocation") return CANON_INVOCATION;
  if (k === "legacy") return CANON_LEGACY;
  if (k === "contains" || k === "contain") return CANON_CONTAINS;

  return null;
}

function validateDiagram(diagram) {
  const errors = [];

  if (!diagram || typeof diagram !== "object") {
    return { valid: false, errors: ["Diagram must be an object."] };
  }

  const nodes = Array.isArray(diagram.nodes) ? diagram.nodes : [];
  const edges = Array.isArray(diagram.edges) ? diagram.edges : [];

  // Build node lookup (after canonicalizing types)
  const nodeById = new Map();

  for (const n of nodes) {
    if (!n?.id || typeof n.id !== "string") {
      errors.push("Each node must have a string id.");
      continue;
    }

    const canonType = canonicalizeNodeType(n.type);
    if (!canonType) {
      errors.push(`Node "${n.id}" has invalid/unknown type "${n.type}".`);
      continue;
    }

    if (nodeById.has(n.id)) {
      errors.push(`Duplicate node id "${n.id}". Node ids must be unique.`);
      continue;
    }

    // Store canonicalized node
    nodeById.set(n.id, { ...n, type: canonType });
  }

  // Validate edges structure (after canonicalizing edge type)
  const canonEdges = [];

  for (const e of edges) {
    if (!e || typeof e !== "object") {
      errors.push("Each edge must be an object.");
      continue;
    }

    const canonEdgeType = canonicalizeEdgeType(e.type);
    if (!canonEdgeType) {
      errors.push(`Edge has invalid/unknown type "${e?.type}".`);
      // continue checking from/to
    }

    if (!e.from || !e.to) {
      errors.push("Each edge must have 'from' and 'to'.");
      continue;
    }

    if (e.from === e.to) {
      errors.push(
        `Edge "${e.type}" cannot connect a node to itself ("${e.from}").`
      );
    }

    if (!nodeById.has(e.from))
      errors.push(`Edge from unknown node "${e.from}".`);
    if (!nodeById.has(e.to)) errors.push(`Edge to unknown node "${e.to}".`);

    canonEdges.push({ ...e, type: canonEdgeType ?? e.type });
  }

  // -----------------------------
  // Structural completeness rules
  // -----------------------------

  // Require at least one Realm (canonical)
  const realmIds = [];
  for (const n of nodeById.values()) {
    if (n?.type === CANON_REALM && typeof n.id === "string")
      realmIds.push(n.id);
  }
  if (realmIds.length === 0) {
    errors.push(`Diagram must contain at least one ${CANON_REALM}.`);
  }

  // Every non-Realm node must be contained in a Realm via Contains edge
  const containedNodeIds = new Set();
  for (const e of canonEdges) {
    if (e?.type !== CANON_CONTAINS || !e.from || !e.to) continue;
    const from = nodeById.get(e.from);
    if (from?.type === CANON_REALM) containedNodeIds.add(e.to);
  }

  for (const n of nodeById.values()) {
    if (!n?.id || typeof n.id !== "string") continue;
    if (n.type === CANON_REALM) continue;

    if (!containedNodeIds.has(n.id)) {
      errors.push(
        `Node "${n.id}" (${n.type}) must be contained in a ${CANON_REALM} using a ${CANON_CONTAINS} edge.`
      );
    }
  }

  // -----------------------------
  // Rule checks (WAM + WAM-AI)
  // -----------------------------

  const isApplicationLike = (t) => t === CANON_APP || t === CANON_AIAPP;
  const isServiceLike = (t) => t === CANON_SERVICE || t === CANON_AISERVICE;

  // Data-like targets (storage)
  // If your enums still include DataUnit somewhere, normalize already maps it to Dataset.
  const isDataLike = (t) => t === CANON_DATASET;

  // Process-like targets (compute)
  const isProcessLike = (t) => t === CANON_PROCESS || t === CANON_AIPROCESS;

  const isLegacyTarget = (t) => isDataLike(t) || isProcessLike(t);
  const isLegacySource = (t) => isApplicationLike(t) || isServiceLike(t);

  for (const e of canonEdges) {
    if (!e?.from || !e?.to) continue;

    const from = nodeById.get(e.from);
    const to = nodeById.get(e.to);
    if (!from || !to) continue;

    // Identity Provider: No edges at all
    if (from.type === CANON_IDP || to.type === CANON_IDP) {
      errors.push(
        `IdentityProvider must not have edges (got ${e.type}: ${from.type} -> ${to.type}).`
      );
      continue;
    }

    // Trust: only Realm -> Realm
    if (e.type === CANON_TRUST) {
      if (!(from.type === CANON_REALM && to.type === CANON_REALM)) {
        errors.push(
          `Trust must be ${CANON_REALM} -> ${CANON_REALM} (got ${from.type} -> ${to.type}).`
        );
      }
    }

    // Invocation:
    // - Application-like -> Service-like
    // - Service-like -> Service-like
    if (e.type === CANON_INVOCATION) {
      const ok =
        (isApplicationLike(from.type) && isServiceLike(to.type)) ||
        (isServiceLike(from.type) && isServiceLike(to.type));

      if (!ok) {
        errors.push(
          `Invocation must be ${CANON_APP}/${CANON_AIAPP} -> ${CANON_SERVICE}/${CANON_AISERVICE} OR ${CANON_SERVICE}/${CANON_AISERVICE} -> ${CANON_SERVICE}/${CANON_AISERVICE} (got ${from.type} -> ${to.type}).`
        );
      }
    }

    // Legacy:
    // - Application-like or Service-like -> Data-like or Process-like
    if (e.type === CANON_LEGACY) {
      if (!(isLegacySource(from.type) && isLegacyTarget(to.type))) {
        errors.push(
          `Legacy must be ${CANON_APP}/${CANON_AIAPP}/${CANON_SERVICE}/${CANON_AISERVICE} -> ${CANON_DATASET}/${CANON_PROCESS}/${CANON_AIPROCESS} (got ${from.type} -> ${to.type}).`
        );
      }
    }

    // Contains: Realm -> any allowed node type (including nested realms)
    if (e.type === CANON_CONTAINS) {
      const toAllowed = WAM_NODE_TYPES.includes(to.type);
      if (!(from.type === CANON_REALM && toAllowed)) {
        errors.push(
          `Contains must be ${CANON_REALM} -> element (got ${from.type} -> ${to.type}).`
        );
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

module.exports = { validateDiagram };
