// backend/models/ai/ai.service.js

const openaiProvider = require("./providers/openai.provider");
const { validateDiagram } = require("../wam/wam.validator");

/* -------------------------
   JSON parsing (strict)
-------------------------- */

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

function clampQuestions(qs, max = 2) {
  const arr = Array.isArray(qs) ? qs.filter(Boolean) : [];
  return arr.slice(0, max);
}

function edgeKey(e) {
  return `${e.type}:${e.from}->${e.to}`;
}

function hasNoInteractionEdges(diagram) {
  const edges = Array.isArray(diagram?.edges) ? diagram.edges : [];
  return edges.filter((e) => ["Invocation", "Legacy", "Trust"].includes(e?.type)).length === 0;
}

function hasEnoughNodes(diagram) {
  const nodes = Array.isArray(diagram?.nodes) ? diagram.nodes : [];
  const nonRealm = nodes.filter((n) => n?.type && n.type !== "Realm");
  return nonRealm.length >= 2;
}

/* -------------------------
   Extra safety: sanity-check (prevents false "valid")
-------------------------- */

function sanityCheckDiagram(diagram) {
  const errors = [];
  const nodes = Array.isArray(diagram?.nodes) ? diagram.nodes : [];
  const edges = Array.isArray(diagram?.edges) ? diagram.edges : [];

  const byId = new Map(nodes.map((n) => [n.id, n]));

  const isAppLike = (t) => t === "Application" || t === "AIApplication";
  const isServiceLike = (t) => t === "Service" || t === "AIService";
  const isLegacyTarget = (t) =>
    t === "DataProvider" || t === "Dataset" || t === "ProcessingUnit" || t === "AIProcess";

  for (const e of edges) {
    const from = byId.get(e.from);
    const to = byId.get(e.to);
    if (!from || !to) continue;

    if (e.type === "Invocation") {
      const ok = (isAppLike(from.type) && isServiceLike(to.type)) || (isServiceLike(from.type) && isServiceLike(to.type));
      if (!ok) {
        errors.push(
          `Invocation must be Application/AIApplication -> Service/AIService OR Service/AIService -> Service/AIService (got ${from.type} -> ${to.type}).`
        );
      }
      // extra: if target is legacy-target, it's definitely invalid invocation
      if (isLegacyTarget(to.type)) {
        errors.push(
          `Invocation cannot target ${to.type}. Use Legacy for data/process access (got ${from.type} -> ${to.type}).`
        );
      }
    }

    if (e.type === "Trust") {
      if (!(from.type === "Realm" && to.type === "Realm")) {
        errors.push(`Trust must be Realm -> Realm (got ${from.type} -> ${to.type}).`);
      }
    }
  }

  return errors;
}

/* -------------------------
   Human-friendly explanation (NO markdown)
   - NO node names (only types)
   - Relationships combined (Invocation + Legacy + Trust together)
-------------------------- */

const TYPE_LABEL = {
  Realm: "Security realm",
  Application: "Application",
  Service: "Service",
  IdentityProvider: "Identity provider",
  DataProvider: "Data store",
  ProcessingUnit: "Processing unit",
  Dataset: "Dataset",
  AIApplication: "AI application",
  AIService: "AI service",
  AIProcess: "AI process",
};

function typeLabel(t) {
  return TYPE_LABEL[t] || String(t || "Element");
}

function pluralize(word, n) {
  return n === 1 ? word : `${word}s`;
}

function summarizeTypes(nodes) {
  const counts = new Map();
  for (const n of nodes) {
    const label = typeLabel(n.type);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const parts = [];
  for (const [label, n] of counts.entries()) {
    parts.push(`${n} ${pluralize(label, n)}`);
  }
  return parts.length ? parts.join(", ") : "no components";
}

function buildHumanExplanation(diagram) {
  const nodes = Array.isArray(diagram?.nodes) ? diagram.nodes : [];
  const edges = Array.isArray(diagram?.edges) ? diagram.edges : [];
  if (nodes.length === 0) return "";

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const realms = nodes.filter((n) => n.type === "Realm");

  const contains = edges.filter((e) => e.type === "Contains");
  const invocations = edges.filter((e) => e.type === "Invocation");
  const legacies = edges.filter((e) => e.type === "Legacy");
  const trusts = edges.filter((e) => e.type === "Trust");

  // containment map
  const realmToChildren = new Map();
  for (const e of contains) {
    if (!realmToChildren.has(e.from)) realmToChildren.set(e.from, []);
    realmToChildren.get(e.from).push(e.to);
  }

  const lines = [];

  // Security boundary (NO realm names; use numbering)
  lines.push("Security boundary");
  if (realms.length === 0) {
    lines.push("• No security realm detected.");
  } else {
    const sortedRealms = [...realms].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    sortedRealms.forEach((r, idx) => {
      const childIds = realmToChildren.get(r.id) || [];
      const childNodes = childIds.map((id) => byId.get(id)).filter(Boolean);
      lines.push(`• Security realm ${idx + 1} contains: ${summarizeTypes(childNodes)}.`);
    });
  }

  // Relationships (combined)
  lines.push("");
  lines.push("Relationships");

  const relLines = [];

  for (const e of invocations) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue;
    relLines.push(`• ${typeLabel(a.type)} invokes ${typeLabel(b.type)}.`);
  }

  for (const e of legacies) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue;
    relLines.push(`• ${typeLabel(a.type)} uses ${typeLabel(b.type)} (Legacy).`);
  }

  for (const e of trusts) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue;
    relLines.push(`• ${typeLabel(a.type)} trusts ${typeLabel(b.type)}.`);
  }

  if (relLines.length === 0) lines.push("• No relationships detected.");
  else lines.push(...relLines);

  // Notes
  const idps = nodes.filter((n) => n.type === "IdentityProvider");
  lines.push("");
  lines.push("Notes");
  if (idps.length > 0) {
    lines.push("• Identity provider present. By WAM rules, identity providers must not have Invocation/Legacy/Trust edges.");
  } else {
    lines.push("• No special constraints detected beyond standard WAM rules.");
  }

  return lines.join("\n");
}

function buildChangeSummary(beforeDiagram, afterDiagram) {
  const beforeEdges = new Set((beforeDiagram?.edges || []).map(edgeKey));
  const afterEdges = new Set((afterDiagram?.edges || []).map(edgeKey));

  const removed = [];
  const added = [];

  for (const k of beforeEdges) if (!afterEdges.has(k)) removed.push(k);
  for (const k of afterEdges) if (!beforeEdges.has(k)) added.push(k);

  if (removed.length === 0 && added.length === 0) return "";

  const lines = [];
  lines.push("What changed");
  if (removed.length > 0) {
    lines.push("• Removed:");
    for (const r of removed) lines.push(`  - ${r}`);
  }
  if (added.length > 0) {
    lines.push("• Added:");
    for (const a of added) lines.push(`  - ${a}`);
  }
  return lines.join("\n");
}

function replyWithExplanation(baseReply, diagram, title = "Summary") {
  const explanation = buildHumanExplanation(diagram);
  if (!explanation) return baseReply;
  return `${baseReply}\n\n${title}\n${explanation}`;
}

/* -------------------------
   Replies
-------------------------- */

function buildReplyFromValidation(validation, diagram) {
  if (validation.valid) {
    return replyWithExplanation("✅ Diagram passed WAM validation.", diagram, "Explanation");
  }

  const base =
    "❌ Diagram violates WAM rules.\n\n" +
    "Issues found:\n" +
    validation.errors.map((e) => `• ${e}`).join("\n") +
    "\n\nClick Fix diagram to repair it automatically.";

  return replyWithExplanation(base, diagram, "Explanation");
}

function buildReplyForImage(validation, diagram) {
  if (validation.valid) {
    return replyWithExplanation("✅ I read your uploaded diagram and it is WAM-compliant.", diagram, "Explanation");
  }

  const base =
    "❌ I read your uploaded diagram and found WAM rule violations.\n\n" +
    "Issues found:\n" +
    validation.errors.map((e) => `• ${e}`).join("\n") +
    "\n\nClick Fix diagram to repair it automatically.";

  return replyWithExplanation(base, diagram, "Explanation");
}

/* -------------------------
   Main flows
-------------------------- */

async function chat(messages, context = {}) {
  const lastUser = [...messages].reverse().find((m) => m?.role === "user")?.content ?? "";

  const hasLastDiagram =
    context && typeof context === "object" && context.lastDiagram && typeof context.lastDiagram === "object";

  const looksLikeExplain =
    typeof lastUser === "string" && /\b(explain|why|what|how|clarify|describe)\b/i.test(lastUser);

  if (hasLastDiagram && looksLikeExplain) {
    return explain(lastUser, context.lastDiagram, context.lastValidation);
  }

  const { text, model } = await openaiProvider.generateDiagram(messages);

  let parsed;
  try {
    parsed = parseJsonStrict(text);
  } catch (err) {
    return {
      reply: "❌ I couldn't parse the AI output as JSON. Try rephrasing your request.",
      meta: { provider: "openai", model, parseError: true, mode: "diagram" },
      raw: text,
      questions: [],
      diagram: { nodes: [], edges: [] },
      validation: { valid: false, errors: ["AI output was not valid JSON."] },
    };
  }

  const diagram = parsed?.diagram ?? { nodes: [], edges: [] };
  const needsClarification = Boolean(parsed?.needs_clarification);
  const questions = clampQuestions(parsed?.questions, 2);

  if (needsClarification) {
    return {
      reply: replyWithExplanation(
        "I need a bit more info to finalize the diagram. Please answer the quick questions below.",
        diagram,
        "What I understood so far"
      ),
      meta: { provider: "openai", model, needsClarification: true, mode: "diagram" },
      questions,
      diagram,
      validation: { valid: false, errors: ["Awaiting clarification before generating a diagram."] },
    };
  }

  // main validation + safety sanity-check
  const validation = validateDiagram(diagram);
  const sanityErrors = sanityCheckDiagram(diagram);

  const mergedValidation = sanityErrors.length
    ? { valid: false, errors: [...(validation.errors || []), ...sanityErrors] }
    : validation;

  return {
    reply: buildReplyFromValidation(mergedValidation, diagram),
    meta: { provider: "openai", model, needsClarification: false, mode: "diagram" },
    questions: [],
    diagram,
    validation: mergedValidation,
  };
}

/**
 * Image -> Diagram
 * - improved edge extraction in multi-realm images
 * - second pass if edges missing
 */
async function imageToDiagram(imageDataUrl, userPrompt = "", context = {}) {
  const { text, model } = await openaiProvider.generateDiagramFromImage(imageDataUrl, userPrompt);

  let parsed;
  try {
    parsed = parseJsonStrict(text);
  } catch (err) {
    return {
      reply: "❌ I couldn't parse the AI output as JSON from the image. Please upload a clearer screenshot.",
      meta: { provider: "openai", model, parseError: true, mode: "image-diagram" },
      raw: text,
      questions: [],
      diagram: { nodes: [], edges: [] },
      validation: { valid: false, errors: ["AI output was not valid JSON."] },
    };
  }

  let diagram = parsed?.diagram ?? { nodes: [], edges: [] };
  let needsClarification = Boolean(parsed?.needs_clarification);
  let questions = clampQuestions(parsed?.questions, 2);

  // Second-pass if edges are missing (edge-focused)
  if (!needsClarification && hasEnoughNodes(diagram) && hasNoInteractionEdges(diagram)) {
    const secondPassNote =
      (userPrompt ? userPrompt + "\n\n" : "") +
      "SECOND PASS (edge-focused): Extract ONLY arrows/relationships. " +
      "Return all relationships even across realm boundaries. " +
      "If arrow is unlabeled: use Legacy when target is Dataset/DataProvider/ProcessingUnit/AIProcess; otherwise Invocation. " +
      "If labeled Trust between realms, output Trust (Realm -> Realm). " +
      "Return STRICT JSON in the same schema. Ask questions ONLY if arrow direction is impossible.";

    const { text: text2 } = await openaiProvider.generateDiagramFromImage(imageDataUrl, secondPassNote);

    try {
      const parsed2 = parseJsonStrict(text2);
      const diagram2 = parsed2?.diagram ?? { nodes: [], edges: [] };
      const needs2 = Boolean(parsed2?.needs_clarification);

      if (!needs2 && hasEnoughNodes(diagram2) && !hasNoInteractionEdges(diagram2)) {
        const v2 = validateDiagram(diagram2);
        const sanity2 = sanityCheckDiagram(diagram2);
        const merged2 = sanity2.length ? { valid: false, errors: [...(v2.errors || []), ...sanity2] } : v2;

        return {
          reply: buildReplyForImage(merged2, diagram2),
          meta: { provider: "openai", model, needsClarification: false, mode: "image-diagram" },
          questions: [],
          diagram: diagram2,
          validation: merged2,
        };
      }

      diagram = diagram2;
      needsClarification = needs2;
      questions = clampQuestions(parsed2?.questions, 2);
    } catch {
      // ignore, continue
    }
  }

  if (needsClarification) {
    return {
      reply: replyWithExplanation(
        "I can read the components, but I need one or two quick confirmations about the arrows.",
        diagram,
        "What I understood so far"
      ),
      meta: { provider: "openai", model, needsClarification: true, mode: "image-diagram" },
      questions,
      diagram,
      validation: { valid: false, errors: ["Awaiting clarification before finalizing the diagram."] },
    };
  }

  const validation = validateDiagram(diagram);
  const uniqErrors = [...new Set(validation.errors)];
validation.errors = uniqErrors;

  const sanityErrors = sanityCheckDiagram(diagram);
  const mergedValidation = sanityErrors.length
    ? { valid: false, errors: [...(validation.errors || []), ...sanityErrors] }
    : validation;

  return {
    reply: buildReplyForImage(mergedValidation, diagram),
    meta: { provider: "openai", model, needsClarification: false, mode: "image-diagram" },
    questions: [],
    diagram,
    validation: mergedValidation,
  };
}

async function repair(userPrompt, diagram, errors) {
  const before = diagram ?? { nodes: [], edges: [] };

  const { text, model } = await openaiProvider.repairDiagram(userPrompt, before, errors);

  let parsed;
  try {
    parsed = parseJsonStrict(text);
  } catch (err) {
    return {
      reply: "❌ I tried to repair the diagram, but the AI response was not valid JSON. Please try again.",
      meta: { provider: "openai", model, parseError: true, mode: "diagram" },
      raw: text,
      diagram: before,
      validation: { valid: false, errors: ["Repair output was not valid JSON."] },
    };
  }

  const repaired = parsed?.diagram ?? { nodes: [], edges: [] };
  const validation = validateDiagram(repaired);
  const sanityErrors = sanityCheckDiagram(repaired);
  const mergedValidation = sanityErrors.length
    ? { valid: false, errors: [...(validation.errors || []), ...sanityErrors] }
    : validation;

  const base = mergedValidation.valid
    ? "✅ I fixed the diagram to satisfy WAM rules."
    : "❌ I attempted a fix, but validation still fails:\n" + mergedValidation.errors.map((e) => `• ${e}`).join("\n");

  const changes = buildChangeSummary(before, repaired);
  const reply = changes
    ? `${base}\n\n${changes}\n\n${replyWithExplanation("", repaired, "Explanation").trim()}`
    : replyWithExplanation(base, repaired, "Explanation");

  return {
    reply,
    meta: { provider: "openai", model, repaired: true, mode: "diagram" },
    diagram: repaired,
    validation: mergedValidation,
  };
}

async function explain(question, lastDiagram, lastValidation) {
  const q = typeof question === "string" ? question.trim() : "";

  const safeDiagram = lastDiagram && typeof lastDiagram === "object" ? lastDiagram : { nodes: [], edges: [] };

  const safeValidation =
    lastValidation && typeof lastValidation === "object" ? lastValidation : { valid: true, errors: [] };

  const { text, model } = await openaiProvider.explainDiagram(q, safeDiagram);

  return {
    reply: text || replyWithExplanation("Here’s the diagram explanation:", safeDiagram, "Explanation"),
    meta: { provider: "openai", model, mode: "explain", needsClarification: false },
    questions: [],
    diagram: safeDiagram,
    validation: safeValidation,
  };
}

module.exports = { chat, repair, explain, imageToDiagram };
