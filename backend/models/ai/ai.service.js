// backend/modules/ai/ai.service.js
/* call LLM provider
parse JSON
apply validation
create response shape */

const openaiProvider = require("./providers/openai.provider");
const { validateDiagram } = require("../wam/wam.validator");

function parseJsonStrict(rawText) {
  if (!rawText || typeof rawText !== "string") {
    throw new Error("Model returned empty response.");
  }

  let text = rawText.trim();

  // Strip accidental code fences
  if (text.startsWith("```")) {
    text = text.replace(/^```[a-zA-Z]*\n?/, "").replace(/```$/, "").trim();
  }
  text = text.replace(/```$/g, "").trim();

  return JSON.parse(text);
}

function buildReplyFromValidation(validation) {
  if (validation.valid) return "Generated a WAM diagram JSON and it passed validation ✅";
  return (
    "Generated a WAM diagram JSON, but validation failed ❌\n" +
    validation.errors.map((e) => `- ${e}`).join("\n")
  );
}

/**
 * Initial generation: messages[] -> AI JSON -> validate -> return
 * Optional: context can include lastDiagram/lastValidation so we can answer follow-up questions.
 *
 * Expected context shape (frontend can send this):
 * {
 *   lastDiagram?: { nodes: [], edges: [] },
 *   lastValidation?: { valid: boolean, errors: string[] }
 * }
 */
async function chat(messages, context = {}) {
  const lastUser = [...messages].reverse().find((m) => m?.role === "user")?.content ?? "";

  // If user is asking a follow-up question AND we have a lastDiagram in context,
  // answer in "explain mode" WITHOUT losing the diagram.
  const hasLastDiagram =
    context &&
    typeof context === "object" &&
    context.lastDiagram &&
    typeof context.lastDiagram === "object";

  const looksLikeExplain =
    typeof lastUser === "string" &&
    /^(why|explain|what|how|clarify)\b/i.test(lastUser.trim());

  if (hasLastDiagram && looksLikeExplain) {
    return explain(lastUser, context.lastDiagram, context.lastValidation);
  }

  // Otherwise: normal diagram generation
  const { text, model } = await openaiProvider.generateDiagram(messages);

  let parsed;
  try {
    parsed = parseJsonStrict(text);
  } catch (err) {
    return {
      reply:
        "I couldn't parse the AI output as JSON. Please try rephrasing your request (e.g., 'Create a WAM with 1 realm, 1 app, 1 service').",
      meta: { provider: "openai", model, parseError: true, mode: "diagram" },
      raw: text,
      questions: [],
      diagram: { nodes: [], edges: [] },
      validation: { valid: false, errors: ["AI output was not valid JSON."] },
    };
  }

  const diagram = parsed?.diagram ?? { nodes: [], edges: [] };
  const needsClarification = Boolean(parsed?.needs_clarification);
  const questions = Array.isArray(parsed?.questions) ? parsed.questions : [];

  // If model says it needs clarification, we don't validate as "valid"
  if (needsClarification) {
    const msg =
      questions.length > 0
        ? `Okay — before I generate the WAM diagram, I need a bit more info:\n- ${questions.join(
            "\n- "
          )}`
        : "Okay — I need a bit more information to create an accurate WAM diagram.";

    return {
      reply: msg,
      meta: {
        provider: "openai",
        model,
        needsClarification: true,
        mode: "diagram",
      },
      questions,
      diagram,
      validation: {
        valid: false,
        errors: ["Awaiting clarification before generating a diagram."],
      },
    };
  }

  const validation = validateDiagram(diagram);

  return {
    reply: buildReplyFromValidation(validation),
    meta: {
      provider: "openai",
      model,
      needsClarification: false,
      mode: "diagram",
    },
    questions: [],
    diagram,
    validation,
  };
}

/**
 * Repair: given original prompt + current diagram + errors -> repaired diagram -> validate -> return
 */
async function repair(userPrompt, diagram, errors) {
  const { text, model } = await openaiProvider.repairDiagram(userPrompt, diagram, errors);

  let parsed;
  try {
    parsed = parseJsonStrict(text);
  } catch (err) {
    return {
      reply:
        "I tried to repair the diagram, but the AI response was not valid JSON. Please try again.",
      meta: { provider: "openai", model, parseError: true, mode: "diagram" },
      raw: text,
      diagram: diagram ?? { nodes: [], edges: [] },
      validation: { valid: false, errors: ["Repair output was not valid JSON."] },
    };
  }

  const repairedDiagram = parsed?.diagram ?? { nodes: [], edges: [] };
  const validation = validateDiagram(repairedDiagram);

  return {
    reply: validation.valid
      ? "I fixed the diagram to satisfy WAM rules ✅"
      : "I attempted a fix, but validation still fails ❌\n" +
        validation.errors.map((e) => `- ${e}`).join("\n"),
    meta: {
      provider: "openai",
      model,
      repaired: true,
      mode: "diagram",
    },
    diagram: repairedDiagram,
    validation,
  };
}

/**
 * Explain: answer user question about the current diagram.
 * IMPORTANT: we return the SAME last diagram + last validation,
 * so the UI does not lose the previously generated diagram.
 */
async function explain(question, lastDiagram, lastValidation) {
  const q = typeof question === "string" ? question.trim() : "";

  const safeDiagram =
    lastDiagram && typeof lastDiagram === "object"
      ? lastDiagram
      : { nodes: [], edges: [] };

  const safeValidation =
    lastValidation && typeof lastValidation === "object"
      ? lastValidation
      : { valid: true, errors: [] };

  const { text, model } = await openaiProvider.explainDiagram(q, safeDiagram);

  return {
    reply: text || "Sure — what would you like to clarify?",
    meta: {
      provider: "openai",
      model,
      mode: "explain",
      needsClarification: false,
    },
    questions: [],
    diagram: safeDiagram, // keep the last correct diagram visible
    validation: safeValidation, // keep status visible too
  };
}

module.exports = { chat, repair, explain };
