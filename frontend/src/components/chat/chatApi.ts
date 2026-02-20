// frontend/src/components/chat/chatApi.ts

export type WamNode = { id: string; type: string; name?: string };
export type WamEdge = { type: string; from: string; to: string };

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AiChatResponse = {
  reply: string;
  meta?: Record<string, unknown>;
  questions?: string[];
  diagram?: { nodes: WamNode[]; edges: WamEdge[] };
  validation?: { valid: boolean; errors: string[] };
};

const API_BASE =
  (import.meta.env.VITE_API_BASE as string | undefined) ??
  "http://localhost:5000"; // fallback

type SendChatPayload = {
  messages: ChatMessage[];
  context?: {
    lastDiagram?: { nodes: WamNode[]; edges: WamEdge[] };
    lastValidation?: { valid: boolean; errors: string[] };
  };
};

export async function sendChatMessage(payload: SendChatPayload): Promise<AiChatResponse> {
  const token = localStorage.getItem("auth-token");
  const res = await fetch(`${API_BASE}/api/ai/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "auth-token": token } : {}),
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Chat API failed (${res.status}): ${text}`);
  }

  return res.json();
}

export async function repairDiagram(payload: {
  userPrompt: string;
  diagram: { nodes: WamNode[]; edges: WamEdge[] };
  errors: string[];
}): Promise<AiChatResponse> {
  const token = localStorage.getItem("auth-token");
  const res = await fetch(`${API_BASE}/api/ai/repair`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "auth-token": token } : {}),
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Repair API failed (${res.status}): ${text}`);
  }

  return res.json();
}

export async function sendImageToDiagram(payload: {
  imageDataUrl: string;
  userPrompt?: string;
  context?: {
    lastDiagram?: { nodes: WamNode[]; edges: WamEdge[] };
    lastValidation?: { valid: boolean; errors: string[] };
  };
}): Promise<AiChatResponse> {
  const token = localStorage.getItem("auth-token");
  const res = await fetch(`${API_BASE}/api/ai/image`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "auth-token": token } : {}),
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Image API failed (${res.status}): ${text}`);
  }

  return res.json();
}
