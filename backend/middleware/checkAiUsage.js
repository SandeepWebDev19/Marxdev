const User = require("../models/User");
const { getAIPromptsLimit } = require("../config/subscriptionPlans");

/**
 * Middleware to check and increment AI usage
 * Resets the count if it's a new day
 */
const checkAiUsage = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    const planName = user.subscription?.plan || "developer";
    const limit = getAIPromptsLimit(planName);

    // Unlimited for enterprise
    if (limit === Infinity) {
      return next();
    }

    const today = new Date().setHours(0, 0, 0, 0);
    const lastPromptDate = user.aiUsage?.lastPromptDate
      ? new Date(user.aiUsage.lastPromptDate).setHours(0, 0, 0, 0)
      : null;

    let promptsUsed = user.aiUsage?.promptsUsedToday || 0;

    // Reset if it's a new day
    if (lastPromptDate !== today) {
      promptsUsed = 0;
    }

    if (promptsUsed >= limit) {
      return res.status(403).json({
        error: "Daily AI prompt limit reached",
        limit,
        plan: planName,
        message: `Your current ${planName} plan allows ${limit} prompts per day. Please upgrade for more.`,
      });
    }

    // Increment and save
    user.aiUsage = {
      promptsUsedToday: promptsUsed + 1,
      lastPromptDate: new Date(),
    };
    await user.save();

    // Add usage info to request for optional response info
    req.aiUsage = {
      used: promptsUsed + 1,
      limit,
    };

    next();
  } catch (err) {
    console.error("AI usage check error:", err.message);
    res.status(500).json({ error: "Failed to verify AI usage" });
  }
};

module.exports = checkAiUsage;
