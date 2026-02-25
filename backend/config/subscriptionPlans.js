/**
 * Subscription Plans Configuration
 * Defines the limits and features for each subscription tier
 */

const SUBSCRIPTION_PLANS = {
  free: {
    name: "free",
    displayName: "Free Plan",
    aiPromptsPerDay: 25,
    allowedExports: ["png", "json"],
    features: {
      manualDrawing: true,
      validation: true,
      costModeling: false,
      voiceDiagram: false,
      integrations: false,
    },
    price: 0,
    currency: "EUR",
  },
  standard: {
    name: "standard",
    displayName: "Standard Plan",
    aiPromptsPerDay: 500,
    allowedExports: ["png", "json", "csv", "xml", "turtle", "json-ld"],
    features: {
      manualDrawing: true,
      validation: true,
      costModeling: true,
      voiceDiagram: false,
      integrations: false,
    },
    price: 9.99,
    currency: "EUR",
  },
  premium: {
    name: "premium",
    displayName: "Premium Plan",
    aiPromptsPerDay: Infinity, // Unlimited
    allowedExports: ["png", "json", "csv", "xml", "turtle", "json-ld"],
    features: {
      manualDrawing: true,
      validation: true,
      costModeling: true,
      voiceDiagram: true,
      integrations: true,
    },
    price: 29.99,
    currency: "EUR",
    availableIntegrations: ["jira", "github", "trello", "slack"],
  },
};

/**
 * Get plan by name
 * @param {string} planName - 'free', 'standard', or 'premium'
 * @returns {Object} Plan configuration
 */
function getPlan(planName) {
  return SUBSCRIPTION_PLANS[planName] || SUBSCRIPTION_PLANS.free;
}

/**
 * Check if export format is allowed for a plan
 * @param {string} planName - Plan name
 * @param {string} format - Export format (e.g., 'png', 'csv')
 * @returns {boolean}
 */
function isExportAllowed(planName, format) {
  const plan = getPlan(planName);
  return plan.allowedExports.includes(format);
}

/**
 * Check if a feature is available for a plan
 * @param {string} planName - Plan name
 * @param {string} feature - Feature name
 * @returns {boolean}
 */
function isFeatureAvailable(planName, feature) {
  const plan = getPlan(planName);
  return plan.features[feature] === true;
}

/**
 * Get AI prompts limit for a plan
 * @param {string} planName - Plan name
 * @returns {number}
 */
function getAIPromptsLimit(planName) {
  const plan = getPlan(planName);
  return plan.aiPromptsPerDay;
}

module.exports = {
  SUBSCRIPTION_PLANS,
  getPlan,
  isExportAllowed,
  isFeatureAvailable,
  getAIPromptsLimit,
};
