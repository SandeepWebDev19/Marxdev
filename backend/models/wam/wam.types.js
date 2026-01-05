// backend/modules/wam/wam.types.js

//define WAM and WAM-AI node and edge types

//WAM core node types
const WAM_NODE_TYPES = [
  "Realm",
  "Application",
  "Service",
  "IdentityProvider",
  "DataUnit",
  "ProcessingUnit",

  // WAM-AI extensions
  "AIApplication",
  "AIService",
  "AIProcess",
  "Dataset",
];

//WAM core edge types

const WAM_EDGE_TYPES = ["Trust", "Invocation", "Legacy", "Contains"];

module.exports = {
  WAM_NODE_TYPES,
  WAM_EDGE_TYPES,
};
