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

TYPE MAPPING:
- DB/Database/Storage => DataProvider
- Dataset => Dataset

EDGE RULES:
- Invocation edges may only target Service or AIService.
- Legacy edges may target DataProvider, Dataset, ProcessingUnit, or AIProcess.
- IdentityProvider must not have Invocation/Legacy/Trust (Contains is allowed).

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
