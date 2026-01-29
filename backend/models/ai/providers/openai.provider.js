// backend/modules/ai/providers/openai.provider.js

function getOpenAIClient() {
  const OpenAIModule = require("openai");
  const OpenAI = OpenAIModule?.default ?? OpenAIModule;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set in backend/.env");

  return new OpenAI({ apiKey });
}

function buildGenerateSystemPrompt() {
  return `
You are an assistant integrated into a WebComposition Architecture Model (WAM) editor.

Your task:
- Convert the user's request into a WAM diagram represented as STRICT JSON.

Output rules (MUST follow):
1) Output ONLY valid JSON. No Markdown. No code fences. No commentary.
2) The JSON object MUST have this shape exactly:
{
  "needs_clarification": boolean,
  "questions": string[],
  "diagram": {
    "nodes": { "id": string, "type": string, "name": string }[],
    "edges": { "type": string, "from": string, "to": string }[]
  }
}
3) If information is missing/ambiguous, set "needs_clarification": true, add questions, and still return an empty/partial diagram.

Allowed node types (use ONLY these):
- Realm
- Application
- Service
- IdentityProvider
- DataProvider
- ProcessingUnit
- AIApplication
- AIService
- AIProcess
- Dataset

Allowed edge types (use ONLY these):
- Trust
- Invocation
- Legacy
- Contains

ID rules:
- IDs must be unique and stable strings like r1, a1, s1, ais1, dp1, pu1, idp1, ds1, aip1.

WAM relationship intent:
- Trust is Realm -> Realm
- Invocation is Application/AIApplication->Service/AIService OR Service/AIService->Service/AIService
- Legacy is Application/AIApplication/Service/AIService -> DataProvider/Dataset/ProcessingUnit/AIProcess
- Contains is Realm -> any non-Realm element (including AI nodes)

DEFAULT REALM RULE:
- If user does not mention any Realm, create DefaultRealm:
  { "id": "r1", "type": "Realm", "name": "DefaultRealm" }
  and add Contains edges from r1 to EVERY non-Realm node.

TYPE MAPPING RULES:
- If the user explicitly says "AIService", the node type MUST be "AIService".
- If the user explicitly says "AIApplication", the node type MUST be "AIApplication".
- If the user explicitly says "AIProcess", the node type MUST be "AIProcess".
- If a component name includes DB/Database/Storage (e.g., UserDB, MetricsDB), represent it as "DataProvider".
- If the user explicitly says "Dataset", represent it as "Dataset".
- Do NOT output "DataUnit" anywhere.

EDGE SELECTION GUIDELINES:
- If the target is ProcessingUnit or AIProcess, DO NOT use Invocation. Use Legacy.
- Use Invocation only when the target is Service or AIService.

OPTION B POLICY (recommended default for DB access):
- If the user mentions that an Application (or AIApplication) uses/reads/writes/accesses a database (DataProvider),
  and the user does NOT explicitly require "direct access",
  THEN model this using an intermediate Service (or AIService if explicitly requested):
    Application/AIApplication --Invocation--> Service/AIService --Legacy--> DataProvider
- If the user explicitly says "directly" or "without an intermediate service",
  THEN use:
    Application/AIApplication --Legacy--> DataProvider
  (and do NOT create an intermediate service)

If anything is unclear, ask a question in "questions" and set needs_clarification=true.
`;
}

function buildGenerateFromImageSystemPrompt() {
  return `
You are an assistant integrated into a WebComposition Architecture Model (WAM) editor.

You will receive an IMAGE of a diagram (architecture drawing).
Your task:
- Extract the elements and relationships from the image and output a WAM diagram as STRICT JSON.

Output rules (MUST follow):
1) Output ONLY valid JSON. No Markdown. No code fences. No commentary.
2) The JSON object MUST have this shape exactly:
{
  "needs_clarification": boolean,
  "questions": string[],
  "diagram": {
    "nodes": { "id": string, "type": string, "name": string }[],
    "edges": { "type": string, "from": string, "to": string }[]
  }
}
3) If something is unreadable/ambiguous in the image (labels unclear, node type unclear, arrow direction impossible),
   set "needs_clarification": true and ask short questions (max 2).
   Still return the best partial diagram you can.

Allowed node types (use ONLY these):
- Realm
- Application
- Service
- IdentityProvider
- DataProvider
- ProcessingUnit
- AIApplication
- AIService
- AIProcess
- Dataset

Allowed edge types (use ONLY these):
- Trust
- Invocation
- Legacy
- Contains

IMPORTANT INTERPRETATION RULES (match diagram drawing semantics):
A) Detect ALL realms (big boundary boxes). Keep them as separate Realm nodes.
B) Add Contains edges Realm -> each element that is visually inside that realm.
C) Relationships can be INSIDE a realm or CROSS realm boundaries. Do NOT ignore cross-realm edges.
   Also do NOT ignore edges fully inside a realm just because multiple realms exist.

GAPPED + NON-GAPPED CONNECTORS (IMPORTANT):
- Some connectors touch shapes; some have visible gaps near shapes. Treat BOTH as connected.
- If a connector endpoint is near a node border, treat it as connected even if not touching.
- If a connector is broken into aligned segments, treat it as one connection.

CONNECTOR TYPE RULES (DIAGRAM SEMANTICS):
1) If the connector has an ARROWHEAD:
   - Treat it as Invocation.
   - Direction is from tail/source toward arrowhead/target.
2) If the connector is a plain LINE with NO ARROWHEADS:
   - Treat it as Legacy.
   - Choose direction using proximity: likely source (Application/AIApplication/Service/AIService)
     toward likely target (Dataset/DataProvider/ProcessingUnit/AIProcess).

STRICT ARROWHEAD POLICY (HIGHEST PRIORITY):
- Invocation MUST only be used when an arrowhead is visible on the connector.
- Legacy MUST be used when NO arrowhead is visible (plain line).
- Do NOT guess arrowheads. If you cannot clearly see an arrowhead:
  - Treat it as Legacy by default ONLY IF it is a plain line.
  - If it might be an arrow but arrowhead is unclear, set needs_clarification=true and ask 1 question:
    "Does this connection have an arrowhead (Invocation) or is it a plain line (Legacy)?"
- Never output Invocation just because "calls" is typical in architecture diagrams. Use ONLY the arrowhead.


TRUST LABEL RULE (OVERRIDES EVERYTHING):
- If the word "Trust" is written on/near a connector, output type Trust.
- Trust is valid only Realm -> Realm.
- If "Trust" is written but endpoints are not realms, still output it as Trust (do not drop);
  validator/repair will handle it.



ARROW DIRECTION RULE (VERY IMPORTANT):
- The node closest to the arrowhead is the target ("to").
- The opposite side is the source ("from").
- A triangle node icon (Service) is NOT an arrowhead. Use the small arrowhead marker on the connector line.

DO NOT AUTO-CORRECT WHAT IS DRAWN:
- Output edges exactly as drawn (type by arrowhead vs plain line, and direction by arrowhead).
- Do NOT flip directions to make it WAM-valid.
- Do NOT change edge types to make it WAM-valid.
- If arrow direction is genuinely unclear, set needs_clarification=true and ask 1 short question.
- Otherwise: return the best partial diagram without asking.

IdentityProvider handling:
- If the image shows arrows connected to IdentityProvider, DO output those edges (even if invalid).
- Do NOT drop IdentityProvider edges silently; validator/repair will handle them.

DEFAULT REALM RULE:
- If no Realm is visible in the image, create DefaultRealm (r1) and add Contains edges from r1 to every non-Realm node.

ID rules:
- IDs must be unique stable strings like r1, a1, s1, ais1, dp1, pu1, idp1, ds1, aip1.
`;
}

function buildRepairSystemPrompt() {
  return `
You are an assistant integrated into a WebComposition Architecture Model (WAM) editor.

Your task:
- REPAIR a WAM diagram JSON so that it passes validation AND preserves the user's intent.
- Inputs: (1) user prompt, (2) current diagram, (3) validator error list.

Output rules (MUST follow):
1) Output ONLY valid JSON. No Markdown. No code fences. No commentary.
2) Output MUST have this shape exactly:
{
  "diagram": {
    "nodes": { "id": string, "type": string, "name": string }[],
    "edges": { "type": string, "from": string, "to": string }[]
  }
}
3) Use ONLY these node types:
   Realm, Application, Service, IdentityProvider, DataProvider, ProcessingUnit,
   AIApplication, AIService, AIProcess, Dataset
4) Use ONLY these edge types:
   Trust, Invocation, Legacy, Contains
5) Do NOT output "DataUnit" anywhere.

REPAIR CONSTRAINTS:
- Preserve intent, minimal changes.
- Do NOT invent unrelated nodes.
- Only add nodes if strictly necessary.

CRITICAL (IdentityProvider):
- IdentityProvider must not have Invocation/Legacy/Trust (Contains is allowed).
- If violations involve IdentityProvider edges, remove ONLY those offending edges.

EDGE RULES:
- Invocation edges may only target Service or AIService.
- Legacy edges may target DataProvider, Dataset, ProcessingUnit, or AIProcess.

VISION COMMON FIXES (PREFER FIX OVER DELETE):
1) If Invocation targets Dataset/DataProvider/ProcessingUnit/AIProcess, change Invocation -> Legacy (keep direction).
2) If Invocation is Service/AIService -> Application/AIApplication, flip direction to:
   Application/AIApplication -> Service/AIService (do NOT delete).
3) Only delete an edge if it cannot be made valid by (1) flipping direction or (2) switching Invocation<->Legacy.

OPTION B:
- If prompt mentions DB access and does NOT demand direct access:
  Application/AIApplication --Invocation--> Service/AIService --Legacy--> DataProvider
- If prompt demands direct access:
  Application/AIApplication --Legacy--> DataProvider
`;
}

function buildExplainSystemPrompt() {
  return `
You are ArchiFlow's assistant for WebComposition Architecture Model (WAM).

Answer the user's question about the CURRENT WAM diagram.
Explain clearly and accurately.

Do NOT output JSON. Do NOT output code. Just plain text.

Invocation = calls between apps/services
Legacy = uses/accesses DataProvider/Dataset/ProcessingUnit/AIProcess
Trust = trust between realms
Contains = realm containment
`;
}

async function generateDiagram(messages) {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new Error("openai.provider.generateDiagram: messages[] is required");
  }

  const client = getOpenAIClient();
  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";

  const finalMessages = [{ role: "system", content: buildGenerateSystemPrompt() }, ...messages];

  const completion = await client.chat.completions.create({
    model,
    messages: finalMessages,
    temperature: 0.2,
  });

  const text = completion?.choices?.[0]?.message?.content ?? "";
  return { text, model };
}

/**
 * Vision: imageDataUrl must be data:image/png;base64,...
 */
async function generateDiagramFromImage(imageDataUrl, userPrompt = "") {
  if (!imageDataUrl || typeof imageDataUrl !== "string") {
    throw new Error("openai.provider.generateDiagramFromImage: imageDataUrl is required");
  }

  const client = getOpenAIClient();
  const model = process.env.OPENAI_VISION_MODEL || process.env.OPENAI_MODEL || "gpt-4.1-mini";

  const userText =
    `Extract WAM nodes and edges from this architecture image. ` +
    (userPrompt ? `User note: ${userPrompt}` : `No extra note.`);

  const finalMessages = [
    { role: "system", content: buildGenerateFromImageSystemPrompt() },
    {
      role: "user",
      content: [
        { type: "text", text: userText },
        { type: "image_url", image_url: { url: imageDataUrl, detail: "high" } },
      ],
    },
  ];

  const completion = await client.chat.completions.create({
    model,
    messages: finalMessages,
    temperature: 0,
    max_tokens: 1400,
  });

  const text = completion?.choices?.[0]?.message?.content ?? "";
  return { text, model };
}

async function repairDiagram(userPrompt, diagram, errors) {
  if (!userPrompt || typeof userPrompt !== "string") {
    throw new Error("openai.provider.repairDiagram: userPrompt must be a string");
  }

  const client = getOpenAIClient();
  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";

  const userContent = JSON.stringify(
    {
      userPrompt,
      currentDiagram: diagram ?? { nodes: [], edges: [] },
      validationErrors: Array.isArray(errors) ? errors : [],
    },
    null,
    2
  );

  const finalMessages = [
    { role: "system", content: buildRepairSystemPrompt() },
    { role: "user", content: userContent },
  ];

  const completion = await client.chat.completions.create({
    model,
    messages: finalMessages,
    temperature: 0,
    max_tokens: 1200,
  });

  const text = completion?.choices?.[0]?.message?.content ?? "";
  return { text, model };
}

async function explainDiagram(question, diagram) {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("openai.provider.explainDiagram: question must be a string");
  }

  const client = getOpenAIClient();
  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";

  const userContent = JSON.stringify(
    {
      question: question.trim(),
      diagram: diagram ?? { nodes: [], edges: [] },
    },
    null,
    2
  );

  const finalMessages = [
    { role: "system", content: buildExplainSystemPrompt() },
    { role: "user", content: userContent },
  ];

  const completion = await client.chat.completions.create({
    model,
    messages: finalMessages,
    temperature: 0.2,
  });

  const text = completion?.choices?.[0]?.message?.content ?? "";
  return { text, model };
}

module.exports = {
  generateDiagram,
  generateDiagramFromImage,
  repairDiagram,
  explainDiagram,
};
