/**
 * Simple test for diagramParser
 * Run with: node backend/common/diagramParser.test.js
 */

const { parseDiagram } = require("../common/diagramParser");

// Example WAM JSON-LD diagram
/** 
 * WAM JSON-LD test models — based on actual editor diagrams.
 * Drop this into backend/common/ and import in your test file.
 *
 * Each model maps directly to a screenshot from the WAM editor.
 */

// ============================================================
// MODEL 1 (Image 1): Single realm, Application + Process Unit
// One invocation: Process Unit → Application
// ============================================================
const model1_simpleRealm = {
  "@context": {
    wam: "https://2019.2.2/wam/",
    rdfs: "http://www.w3.org/2000/01/rdf-schema#",
  },
  "@graph": [
    {
      "@id": "realm-1",
      "@type": "wam:securityRealm",
      "rdfs:label": "Security Realm",
    },
    {
      "@id": "app-1",
      "@type": "wam:application",
      "rdfs:label": "Application",
    },
    {
      "@id": "pu-1",
      "@type": "wam:processUnit",
      "rdfs:label": "Process Unit",
    },
    {
      "@id": "inv-1",
      "@type": "wam:invocation",
      "wam:from": { "@id": "pu-1" },
      "wam:to": { "@id": "app-1" },
    },
  ],
};

// ============================================================
// MODEL 2 (Image 2): Two realms, cross-realm trust
// Realm2: Service2, Service1, AI Process, AI Application
// Realm3: AI Service, AI Application, Identity Provider
// Invocations: Service2→Service1, AI Process→AI Application,
//              AI Service→AI Application (in realm3)
// Trust: Realm2 → Realm3
// ============================================================
const model2_twoRealms = {
  "@context": {
    wam: "https://2019.2.2/wam/",
    rdfs: "http://www.w3.org/2000/01/rdf-schema#",
  },
  "@graph": [
    // Realms
    {
      "@id": "realm-2",
      "@type": "wam:securityRealm",
      "rdfs:label": "Security Realm2",
    },
    {
      "@id": "realm-3",
      "@type": "wam:securityRealm",
      "rdfs:label": "Security Realm3",
    },
    // Realm 2 components
    {
      "@id": "svc-2",
      "@type": "wam:service",
      "rdfs:label": "Service2",
    },
    {
      "@id": "svc-1",
      "@type": "wam:service",
      "rdfs:label": "Service1",
    },
    {
      "@id": "pu-ai",
      "@type": "wam:processUnit",
      "rdfs:label": "AI Process",
    },
    {
      "@id": "app-ai-1",
      "@type": "wam:application",
      "rdfs:label": "AI Application",
    },
    // Realm 3 components
    {
      "@id": "svc-ai",
      "@type": "wam:service",
      "rdfs:label": "AI Service",
    },
    {
      "@id": "app-ai-2",
      "@type": "wam:application",
      "rdfs:label": "AI Application",
    },
    {
      "@id": "idp-1",
      "@type": "wam:identityProvider",
      "rdfs:label": "Identity Provider",
    },
    // Invocations
    {
      "@id": "inv-1",
      "@type": "wam:invocation",
      "wam:from": { "@id": "svc-2" },
      "wam:to": { "@id": "svc-1" },
    },
    {
      "@id": "inv-2",
      "@type": "wam:invocation",
      "wam:from": { "@id": "pu-ai" },
      "wam:to": { "@id": "app-ai-1" },
    },
    {
      "@id": "inv-3",
      "@type": "wam:invocation",
      "wam:from": { "@id": "svc-ai" },
      "wam:to": { "@id": "app-ai-2" },
    },
    // Trust
    {
      "@id": "trust-1",
      "@type": "wam:trust",
      "wam:from": { "@id": "realm-2" },
      "wam:to": { "@id": "realm-3" },
    },
  ],
};

// ============================================================
// MODEL 3 (Image 3): Single realm — Application, Service,
// Identity Provider
// One invocation: Application → Service
// ============================================================
const model3_appServiceIdp = {
  "@context": {
    wam: "https://2019.2.2/wam/",
    rdfs: "http://www.w3.org/2000/01/rdf-schema#",
  },
  "@graph": [
    {
      "@id": "realm-1",
      "@type": "wam:securityRealm",
      "rdfs:label": "Security Realm",
    },
    {
      "@id": "app-1",
      "@type": "wam:application",
      "rdfs:label": "Application",
    },
    {
      "@id": "svc-1",
      "@type": "wam:service",
      "rdfs:label": "Service",
    },
    {
      "@id": "idp-1",
      "@type": "wam:identityProvider",
      "rdfs:label": "Identity Provider",
    },
    {
      "@id": "inv-1",
      "@type": "wam:invocation",
      "wam:from": { "@id": "app-1" },
      "wam:to": { "@id": "svc-1" },
    },
  ],
};

// ============================================================
// MODEL 4 (Image 4): Single realm — Service + Identity Provider
// One invocation: Identity Provider → Service
// ============================================================
const model4_serviceIdp = {
  "@context": {
    wam: "https://2019.2.2/wam/",
    rdfs: "http://www.w3.org/2000/01/rdf-schema#",
  },
  "@graph": [
    {
      "@id": "realm-1",
      "@type": "wam:securityRealm",
      "rdfs:label": "Security Realm",
    },
    {
      "@id": "svc-1",
      "@type": "wam:service",
      "rdfs:label": "Service",
    },
    {
      "@id": "idp-1",
      "@type": "wam:identityProvider",
      "rdfs:label": "Identity Provider",
    },
    {
      "@id": "inv-1",
      "@type": "wam:invocation",
      "wam:from": { "@id": "idp-1" },
      "wam:to": { "@id": "svc-1" },
    },
  ],
};

// ============================================================
// MODEL 5 (Image 5): Single realm — Service, Dataset,
// AI Application, Identity Provider
// Two invocations: Service→Dataset, AI Application→Identity Provider
// ============================================================
const model5_mixedComponents = {
  "@context": {
    wam: "https://2019.2.2/wam/",
    rdfs: "http://www.w3.org/2000/01/rdf-schema#",
  },
  "@graph": [
    {
      "@id": "realm-1",
      "@type": "wam:securityRealm",
      "rdfs:label": "Security Realm",
    },
    {
      "@id": "svc-1",
      "@type": "wam:service",
      "rdfs:label": "Service",
    },
    {
      "@id": "dp-1",
      "@type": "wam:dataProvider",
      "rdfs:label": "Dataset",
    },
    {
      "@id": "app-ai-1",
      "@type": "wam:application",
      "rdfs:label": "AI Application",
    },
    {
      "@id": "idp-1",
      "@type": "wam:identityProvider",
      "rdfs:label": "Identity Provider",
    },
    {
      "@id": "inv-1",
      "@type": "wam:invocation",
      "wam:from": { "@id": "svc-1" },
      "wam:to": { "@id": "dp-1" },
    },
    {
      "@id": "inv-2",
      "@type": "wam:invocation",
      "wam:from": { "@id": "app-ai-1" },
      "wam:to": { "@id": "idp-1" },
    },
  ],
};

// ============================================================
// MODEL 6 (Image 6): Two realms with trust + cross-realm invocation
// DefaultRealm: AI Service, Process Unit, IP1
// Security Realm: Dataset, AI Application
// Invocations: AI Service→Process Unit, DefaultRealm→Dataset,
//              Dataset→AI Application
// Trust: DefaultRealm → Security Realm
// ============================================================
const model6_crossRealm = {
  "@context": {
    wam: "https://2019.2.2/wam/",
    rdfs: "http://www.w3.org/2000/01/rdf-schema#",
  },
  "@graph": [
    // Realms
    {
      "@id": "realm-default",
      "@type": "wam:securityRealm",
      "rdfs:label": "DefaultRealm",
    },
    {
      "@id": "realm-sec",
      "@type": "wam:securityRealm",
      "rdfs:label": "Security Realm",
    },
    // DefaultRealm components
    {
      "@id": "svc-ai",
      "@type": "wam:service",
      "rdfs:label": "AI Service",
    },
    {
      "@id": "pu-1",
      "@type": "wam:processUnit",
      "rdfs:label": "Process Unit",
    },
    {
      "@id": "idp-1",
      "@type": "wam:identityProvider",
      "rdfs:label": "IP1",
    },
    // Security Realm components
    {
      "@id": "dp-1",
      "@type": "wam:dataProvider",
      "rdfs:label": "Dataset",
    },
    {
      "@id": "app-ai",
      "@type": "wam:application",
      "rdfs:label": "AI Application",
    },
    // Invocations
    {
      "@id": "inv-1",
      "@type": "wam:invocation",
      "wam:from": { "@id": "svc-ai" },
      "wam:to": { "@id": "pu-1" },
    },
    {
      "@id": "inv-2",
      "@type": "wam:invocation",
      "wam:from": { "@id": "realm-default" },
      "wam:to": { "@id": "dp-1" },
    },
    {
      "@id": "inv-3",
      "@type": "wam:invocation",
      "wam:from": { "@id": "dp-1" },
      "wam:to": { "@id": "app-ai" },
    },
    // Trust
    {
      "@id": "trust-1",
      "@type": "wam:trust",
      "wam:from": { "@id": "realm-default" },
      "wam:to": { "@id": "realm-sec" },
    },
  ],
};

// ============================================================
// MODEL 7 (Image 7): Single realm — Application + Process Unit
// One invocation: Application → Process Unit
// ============================================================
const model7_appProcess = {
  "@context": {
    wam: "https://2019.2.2/wam/",
    rdfs: "http://www.w3.org/2000/01/rdf-schema#",
  },
  "@graph": [
    {
      "@id": "realm-1",
      "@type": "wam:securityRealm",
      "rdfs:label": "Security Realm",
    },
    {
      "@id": "app-1",
      "@type": "wam:application",
      "rdfs:label": "Application",
    },
    {
      "@id": "pu-1",
      "@type": "wam:processUnit",
      "rdfs:label": "Process Unit",
    },
    {
      "@id": "inv-1",
      "@type": "wam:invocation",
      "wam:from": { "@id": "app-1" },
      "wam:to": { "@id": "pu-1" },
    },
  ],
};

// ============================================================
// MODEL 8 (Image 8): Classic WAM paper — 4 realms, full federation
// Realm A: APP1
// Realm B: WS1, PROC1
// Realm C: WS2, DATA1, IP2
// Realm D: APP2
// Invocations: APP1→WS1, APP1→WS2, WS1→WS2, WS2→DATA1
// Trusts: RealmC→RealmB, APP2→IP1, RealmD→IP1
// ============================================================
const model8_fullFederation = {
  "@context": {
    wam: "https://2019.2.2/wam/",
    rdfs: "http://www.w3.org/2000/01/rdf-schema#",
  },
  "@graph": [
    // 4 Realms
    {
      "@id": "realm-a",
      "@type": "wam:securityRealm",
      "rdfs:label": "Realm A",
    },
    {
      "@id": "realm-b",
      "@type": "wam:securityRealm",
      "rdfs:label": "Realm B",
    },
    {
      "@id": "realm-c",
      "@type": "wam:securityRealm",
      "rdfs:label": "Realm C",
    },
    {
      "@id": "realm-d",
      "@type": "wam:securityRealm",
      "rdfs:label": "Realm D",
    },
    // Realm A
    {
      "@id": "app-1",
      "@type": "wam:application",
      "rdfs:label": "APP1",
    },
    // Realm B
    {
      "@id": "ws-1",
      "@type": "wam:service",
      "rdfs:label": "WS1",
    },
    {
      "@id": "proc-1",
      "@type": "wam:processUnit",
      "rdfs:label": "PROC1",
    },
    // Realm C
    {
      "@id": "ws-2",
      "@type": "wam:service",
      "rdfs:label": "WS2",
    },
    {
      "@id": "data-1",
      "@type": "wam:dataProvider",
      "rdfs:label": "DATA1",
    },
    {
      "@id": "ip-2",
      "@type": "wam:identityProvider",
      "rdfs:label": "IP 2",
    },
    // Standalone (between realms)
    {
      "@id": "ip-1",
      "@type": "wam:identityProvider",
      "rdfs:label": "IP 1",
    },
    // Realm D
    {
      "@id": "app-2",
      "@type": "wam:application",
      "rdfs:label": "APP2",
    },
    // Invocations
    {
      "@id": "inv-1",
      "@type": "wam:invocation",
      "wam:from": { "@id": "app-1" },
      "wam:to": { "@id": "ws-1" },
    },
    {
      "@id": "inv-2",
      "@type": "wam:invocation",
      "wam:from": { "@id": "app-1" },
      "wam:to": { "@id": "ws-2" },
    },
    {
      "@id": "inv-3",
      "@type": "wam:invocation",
      "wam:from": { "@id": "ws-1" },
      "wam:to": { "@id": "ws-2" },
    },
    {
      "@id": "inv-4",
      "@type": "wam:invocation",
      "wam:from": { "@id": "ws-2" },
      "wam:to": { "@id": "data-1" },
    },
    // Trusts
    {
      "@id": "trust-1",
      "@type": "wam:trust",
      "wam:from": { "@id": "realm-c" },
      "wam:to": { "@id": "realm-b" },
    },
    {
      "@id": "trust-2",
      "@type": "wam:trust",
      "wam:from": { "@id": "app-2" },
      "wam:to": { "@id": "ip-1" },
    },
    {
      "@id": "trust-3",
      "@type": "wam:trust",
      "wam:from": { "@id": "realm-d" },
      "wam:to": { "@id": "ip-1" },
    },
  ],
};

// ============================================================
// Expected counts for quick assertions
// ============================================================
const expectedCounts = {
  model1_simpleRealm:     { components: 3,  connections: 1 },
  model2_twoRealms:       { components: 9,  connections: 4 },
  model3_appServiceIdp:   { components: 4,  connections: 1 },
  model4_serviceIdp:      { components: 3,  connections: 1 },
  model5_mixedComponents: { components: 5,  connections: 2 },
  model6_crossRealm:      { components: 7,  connections: 4 },
  model7_appProcess:      { components: 3,  connections: 1 },
  model8_fullFederation:  { components: 12, connections: 7 },
};

// All models to test
const allModels = {
  model1_simpleRealm,
  model2_twoRealms,
  model3_appServiceIdp,
  model4_serviceIdp,
  model5_mixedComponents,
  model6_crossRealm,
  model7_appProcess,
  model8_fullFederation,
};

module.exports = {
  ...allModels,
  expectedCounts,
};

// ============================================================
// Test Runner
// ============================================================

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passed++;
  } else {
    console.log(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

console.log("=== Testing diagramParser ===\n");

// Loop through all models
for (const [modelName, model] of Object.entries(allModels)) {
  console.log(`\n--- Testing ${modelName} ---`);

  let result;
  try {
    result = parseDiagram(model);
  } catch (err) {
    console.log(`  ✗ FAIL: Failed to parse - ${err.message}`);
    failed++;
    continue;
  }

  // Get expected counts
  const expected = expectedCounts[modelName];

  // Test component count
  assert(
    result.summary.totalComponents === expected.components,
    `Components: expected ${expected.components}, got ${result.summary.totalComponents}`
  );

  // Test connection count
  assert(
    result.summary.totalConnections === expected.connections,
    `Connections: expected ${expected.connections}, got ${result.summary.totalConnections}`
  );

  // Verify all components have labels (not just IDs)
  const allHaveLabels = result.components.every(
    (c) => c.label && c.label !== c.id
  );
  assert(allHaveLabels, "All components have labels resolved");

  // Verify connections have from/to resolved to labels
  const connectionsResolved = result.connections.every(
    (c) => c.from && c.to && c.fromId && c.toId
  );
  assert(connectionsResolved, "All connections have from/to resolved");

  // Print summary for this model
  console.log(`  Summary: ${result.summary.totalComponents} components, ${result.summary.totalConnections} connections`);
  console.log(`  Types: ${JSON.stringify(result.summary.componentCounts)}`);
}

// Test error handling
console.log("\n--- Testing Error Handling ---");

try {
  parseDiagram(null);
  assert(false, "Should throw error for null input");
} catch (err) {
  assert(
    err.message.includes("Invalid JSON-LD"),
    "Throws meaningful error for null input"
  );
}

try {
  parseDiagram({});
  assert(false, "Should throw error for missing @graph");
} catch (err) {
  assert(
    err.message.includes("@graph"),
    "Throws meaningful error for missing @graph"
  );
}

// Final Summary
console.log("\n=== Test Summary ===");
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);

if (failed > 0) {
  process.exit(1);
}

console.log("\nAll tests passed!");
