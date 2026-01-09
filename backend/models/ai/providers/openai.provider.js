// backend/modules/ai/providers/openai.provider.js

/**
 * OpenAI provider adapter (CommonJS).
 * - generateDiagram(): produce STRICT JSON output for WAM diagrams
 * - repairDiagram(): repair a diagram using validator error list
 * - explainDiagram(): explain a given diagram / answer user's questions about it
 *
 * Key goals:
 * 1) Use WAM + WAM-AI node/edge types.
 * 2) Option B default for DB access (App -> Service -> DB), unless user explicitly requests direct access.
 * 3) Repair must preserve intent and MUST NOT "cheat" by inventing unrelated nodes.
 * 4) If ProcessingUnit / AIProcess is involved, prefer Legacy (NOT Invocation).
 */

function getOpenAIClient() {
  // eslint-disable-next-line global-require
  const OpenAIModule = require("openai");
  const OpenAI = OpenAIModule?.default ?? OpenAIModule;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not set in backend/.env");
  }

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
- DataUnit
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
- IDs must be unique and stable strings like r1, a1, s1, ais1, du1, pu1, idp1, ds1, aip1.

WAM relationship intent:
- Trust is Realm -> Realm
- Invocation is Application/AIApplication->Service/AIService OR Service/AIService->Service/AIService
- Legacy is Application/AIApplication/Service/AIService -> DataUnit/Dataset/ProcessingUnit/AIProcess
- Contains is Realm -> any non-Realm element (including AI nodes)

IMPORTANT DEFAULT REALM RULE:
- If user does not mention any Realm, create DefaultRealm:
  { "id": "r1", "type": "Realm", "name": "DefaultRealm" }
  and add Contains edges from r1 to EVERY non-Realm node.

TYPE MAPPING RULES:
- If the user explicitly says "AIService", the node type MUST be "AIService".
- If the user explicitly says "AI Application" / "AIApplication", the node type MUST be "AIApplication".
- If the user explicitly says "AIProcess", the node type MUST be "AIProcess".
- If a component name includes DB/Database/Storage (e.g., UserDB, MetricsDB), represent it as "DataUnit" (not Service, not Dataset).
- Do NOT invent extra nodes for role words like "DataProvider" unless the user clearly wants a separate component.

EDGE SELECTION GUIDELINES (important):
- If the target is ProcessingUnit or AIProcess, DO NOT use Invocation. Use Legacy.
- Use Invocation only when the target is Service or AIService.

OPTION B POLICY (BEST-PRACTICE DEFAULT FOR DATABASE ACCESS):
- If the user mentions that an Application (or AIApplication) uses/reads/writes/accesses a database (DataUnit),
  and the user does NOT explicitly require "direct access",
  THEN model this using an intermediate Service (or AIService if explicitly requested):
    Application/AIApplication --Invocation--> Service/AIService --Legacy--> DataUnit
  Choose a reasonable service name derived from the database name:
    e.g. MetricsDB => MetricsService, UserDB => UserService, OrdersDB => OrdersService
- If the user explicitly says "directly" or "without an intermediate service",
  THEN use:
    Application/AIApplication --Legacy--> DataUnit
  (and do NOT create an intermediate service)

CLARIFICATION CHECKLIST (ask BEFORE generating if unclear):
- Realm: If user did not specify a realm name, ask if DefaultRealm is OK or they want to name it.
- DB access: If a DB is mentioned, ask whether direct Legacy is desired or via intermediate service (recommended).
- AI modeling: If user says “AI inside the app” but not explicit AIApplication vs AIService, ask which they want.
- If the user mentions two organizations/areas, ask if they want two separate realms + a trust edge.

If anything is unclear, ask a question in "questions" and set needs_clarification=true.
`;
}

function buildRepairSystemPrompt() {
  return `
You are an assistant integrated into a WebComposition Architecture Model (WAM) editor.

Your task:
- REPAIR a WAM diagram JSON so that it passes validation AND preserves the user's intent.
- You will be given:
  (1) the user's original intent (prompt),
  (2) the current diagram,
  (3) the validator error list.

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
   Realm, Application, Service, IdentityProvider, DataUnit, ProcessingUnit,
   AIApplication, AIService, AIProcess, Dataset
4) Use ONLY these edge types:
   Trust, Invocation, Legacy, Contains

NON-NEGOTIABLE REPAIR CONSTRAINTS (must follow):
- Preserve intent: Do NOT remove or ignore relationships that the user explicitly described.
- Do NOT "cheat" by inventing unrelated nodes.
- Do NOT add new nodes unless STRICTLY NECESSARY to satisfy the rules AND still reflect the user's intent.
- Prefer MINIMAL changes.

TYPE MAPPING (must follow):
- If intent includes AIService, ensure that component type is AIService (not Service).
- If intent includes AIApplication, ensure that component type is AIApplication (not Application).
- If intent includes AIProcess, ensure that component type is AIProcess.
- If user mentions DB/Database/Storage, ensure it is a DataUnit (not Service, not Dataset).

EDGE REPAIR RULES (must follow):
- If an invalid Invocation involves ProcessingUnit or AIProcess as target, replace it with Legacy.
- Invocation edges may only target Service or AIService.
- Legacy edges may target DataUnit, Dataset, ProcessingUnit, or AIProcess.

OPTION B POLICY (BEST-PRACTICE DEFAULT FOR DATABASE ACCESS):
- If the user prompt mentions database access and does NOT explicitly demand "direct access":
  enforce:
    Application/AIApplication --Invocation--> Service/AIService --Legacy--> DataUnit
  Create exactly ONE reasonable Service node if missing.
- If the prompt explicitly says "directly" or "without intermediate service":
  enforce:
    Application/AIApplication --Legacy--> DataUnit
  Do not invent an intermediate service.

Your goal is to output a repaired diagram that passes validation while staying faithful to the user's request.
`;
}

function buildExplainSystemPrompt() {
  return `
You are ArchiFlow's assistant for WebComposition Architecture Model (WAM).

Your task:
- Answer the user's question about the CURRENT WAM diagram.
- Explain clearly (friendly and simple), but accurate.
- Do NOT output JSON. Do NOT output code. Just plain text.

Rules:
- If user asks "why" or "what does this edge mean", explain using WAM semantics:
  Invocation = calls between apps/services
  Legacy = uses/accesses data/process units
  Trust = trust between realms
  Contains = realm containment
- If the question suggests a mistake, point it out and suggest what to change.
- Keep it short (2–6 sentences). If needed, add a small bullet list.
`;
}

async function generateDiagram(messages) {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new Error("openai.provider.generateDiagram: messages[] is required");
  }

  const client = getOpenAIClient();
  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";

  const finalMessages = [
    { role: "system", content: buildGenerateSystemPrompt() },
    ...messages,
  ];

  const completion = await client.chat.completions.create({
    model,
    messages: finalMessages,
    temperature: 0.2,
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
    temperature: 0.1,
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

module.exports = { generateDiagram, repairDiagram, explainDiagram };
