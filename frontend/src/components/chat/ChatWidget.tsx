import { useEffect, useMemo, useRef, useState } from "react";
import "./ChatWidget.css";

import {
  repairDiagram,
  sendChatMessage,
  type AiChatResponse,
  type ChatMessage,
  type WamEdge,
  type WamNode,
} from "./chatApi";

import type { AiDiagram } from "../Canvas/MainCanvas";

type UiRole = "user" | "assistant";

type UiMessage = {
  role: UiRole;
  content: string;
  payload?: unknown;
};

type ChatWidgetProps = {
  open: boolean;
  onClose: () => void;
  onApplyDiagram: (diagram: { nodes: any[]; edges: any[] }) => void;
};


export default function ChatWidget({ open, onClose, onApplyDiagram }: ChatWidgetProps) {
  const [messages, setMessages] = useState<UiMessage[]>([
    {
      role: "assistant",
      content:
        "Welcome to ArchiFlow 👋\n\n" +
        "Describe the system or idea you want to design in simple or technical terms" +
        " I’ll guide you step by step and turn it into a validated WAM architecture diagram.\n\n" +
        "What I’ll do:\n" +
        "• Ask clarification questions if something is unclear\n" +
        "• Model applications, services, AI components, data, and security realms\n" +
        "• Generate a WAM-compliant diagram (JSON)\n" +
        "• Validate the architecture and fix rule violations if needed\n\n" +
        "Start by describing what you want to build.",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [showDetails, setShowDetails] = useState(false);
  const [repairing, setRepairing] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, repairing]);

  const lastAssistantPayload = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.role === "assistant" && m.payload) return m.payload as AiChatResponse;
    }
    return null;
  }, [messages]);

  const lastDiagram = useMemo(() => {
    const d = lastAssistantPayload?.diagram;
    if (d && Array.isArray(d.nodes) && Array.isArray(d.edges)) return d;
    return { nodes: [], edges: [] };
  }, [lastAssistantPayload]);

  const lastValidation = useMemo(() => {
    const v = lastAssistantPayload?.validation;
    if (v && typeof v.valid === "boolean" && Array.isArray(v.errors)) return v;
    return { valid: true, errors: [] };
  }, [lastAssistantPayload]);

  const lastUserPrompt = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.role === "user") return m.content;
    }
    return "";
  }, [messages]);

  async function onSend() {
    const text = input.trim();
    if (!text || loading || repairing) return;

    const nextMessages: UiMessage[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const apiMessages: ChatMessage[] = nextMessages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

      const res = await sendChatMessage({
        messages: apiMessages,
        context: {
          lastDiagram,
          lastValidation,
        },
      });

      setMessages((prev) => [...prev, { role: "assistant", content: res.reply ?? "OK", payload: res }]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry—something went wrong. Please try again.", payload: { error: String(e) } },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function onFixDiagram() {
    if (!lastAssistantPayload) return;

    const diagram = lastAssistantPayload.diagram ?? { nodes: [], edges: [] };
    const nodes = (diagram.nodes ?? []) as WamNode[];
    const edges = (diagram.edges ?? []) as WamEdge[];
    const errors = lastAssistantPayload.validation?.errors ?? [];
    if (!lastUserPrompt) return;

    setRepairing(true);
    try {
      const res = await repairDiagram({
        userPrompt: lastUserPrompt,
        diagram: { nodes, edges },
        errors,
      });

      setMessages((prev) => [...prev, { role: "assistant", content: res.reply ?? "OK", payload: res }]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "I couldn't repair the diagram right now. Please try again.", payload: { error: String(e) } },
      ]);
    } finally {
      setRepairing(false);
    }
  }

  const canOfferFix =
    !!lastAssistantPayload &&
    lastAssistantPayload.meta?.needsClarification !== true &&
    lastAssistantPayload.validation?.valid === false;

  const canApplyToCanvas =
    !!onApplyDiagram &&
    !!lastAssistantPayload &&
    lastAssistantPayload.meta?.needsClarification !== true &&
    Array.isArray(lastAssistantPayload.diagram?.nodes) &&
    Array.isArray(lastAssistantPayload.diagram?.edges);

  if (!open) return null;

  return (
    <div className="chatOverlay" onClick={onClose}>
      <div className="chatPanel" onClick={(e) => e.stopPropagation()}>
        <div className="chatHeader">
          <div className="chatTitle">Assistant</div>

          <div className="chatHeaderRight">
            <label className="chatToggle">
              <input type="checkbox" checked={showDetails} onChange={(e) => setShowDetails(e.target.checked)} />
              Show details
            </label>

            <button className="chatClose" onClick={onClose} aria-label="Close chat" type="button">
              ✕
            </button>
          </div>
        </div>

        <div className="chatMessages">
          {messages.map((m, idx) => (
            <div key={idx} className={`chatRow ${m.role === "user" ? "right" : "left"}`}>
              <div className={`bubble ${m.role}`}>{m.content}</div>
            </div>
          ))}

          {(loading || repairing) && (
            <div className="chatRow left">
              <div className="bubble assistant">{repairing ? "Fixing diagram…" : "Generating the validated diagram…"}</div>
            </div>
          )}

          {canOfferFix && (
            <div className="chatFixRow">
              <button className="fixBtn" onClick={() => void onFixDiagram()} disabled={repairing || loading} type="button">
                Fix diagram to satisfy WAM rules
              </button>
            </div>
          )}

          {/* NEW: Apply button */}
          {canApplyToCanvas && (
            <div className="chatFixRow">
              <button
                type="button"
                className="fixBtn"
                onClick={() => onApplyDiagram(lastDiagram)}
                disabled={!lastDiagram || (lastDiagram.nodes?.length ?? 0) === 0}
              >
                Apply diagram to canvas
              </button>
            </div>
          )}

          {showDetails && lastAssistantPayload && (
            <div className="detailsPanel">
              <div className="detailsTitle">Latest response details</div>

              <div className="section">
                <div className="sectionTitle">Validation</div>
                <div>
                  Status:{" "}
                  <span className="status">
                    {lastAssistantPayload.validation?.valid ? "VALID ✅" : "INVALID ❌"}
                  </span>
                </div>

                {!lastAssistantPayload.validation?.valid && (lastAssistantPayload.validation?.errors?.length ?? 0) > 0 && (
                  <ul className="errors">
                    {lastAssistantPayload.validation?.errors?.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="section">
                <div className="sectionTitle">Diagram</div>

                <div className="twoCols">
                  <div>
                    <div className="sectionTitleSmall">Nodes</div>
                    <ul className="list">
                      {(lastAssistantPayload.diagram?.nodes ?? []).map((n, i) => (
                        <li key={i}>
                          <b>{n.id}</b> : {n.type}
                          {n.name ? ` (${n.name})` : ""}
                        </li>
                      ))}
                      {(lastAssistantPayload.diagram?.nodes ?? []).length === 0 && <li>No nodes</li>}
                    </ul>
                  </div>

                  <div>
                    <div className="sectionTitleSmall">Edges</div>
                    <ul className="list">
                      {(lastAssistantPayload.diagram?.edges ?? []).map((e, i) => (
                        <li key={i}>
                          {e.type}: <b>{e.from}</b> → <b>{e.to}</b>
                        </li>
                      ))}
                      {(lastAssistantPayload.diagram?.edges ?? []).length === 0 && <li>No edges</li>}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="section">
                <div className="sectionTitle">Raw JSON</div>
                <pre className="rawJson">{JSON.stringify(lastAssistantPayload, null, 2)}</pre>
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        <div className="chatInputBar">
          <label className="attachBtn" title="Attach" aria-label="Attach">
            📎
            <input type="file" className="fileInput" />
          </label>

          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void onSend();
            }}
            placeholder="Message to ArchiFlow…"
            className="chatInput"
          />

          <button onClick={() => void onSend()} disabled={loading || repairing} className="sendBtn" type="button">
            Send
          </button>
        </div>
      </div>
    </div>
  );
}



// import { useEffect, useMemo, useRef, useState } from "react";
// import "./ChatWidget.css";

// import {
//   repairDiagram,
//   sendChatMessage,
//   type AiChatResponse,
//   type ChatMessage,
//   type WamEdge,
//   type WamNode,
// } from "./chatApi";

// type UiRole = "user" | "assistant";

// type UiMessage = {
//   role: UiRole;
//   content: string;
//   payload?: unknown;
// };

// type ChatWidgetProps = {
//   open: boolean;
//   onClose: () => void;
// };

// export default function ChatWidget({ open, onClose }: ChatWidgetProps) {
//   const [messages, setMessages] = useState<UiMessage[]>([
//   {
//     role: "assistant",
//     content:
//       "Welcome to ArchiFlow 👋\n\n" +
//       "Describe the system or idea you want to design in simple or technical terms" +
//       " I’ll guide you step by step and turn it into a validated WAM architecture diagram.\n\n" +
//       "What I’ll do:\n" +
//       "• Ask clarification questions if something is unclear\n" +
//       "• Model applications, services, AI components, data, and security realms\n" +
//       "• Generate a WAM-compliant diagram (JSON)\n" +
//       "• Validate the architecture and fix rule violations if needed\n\n" +
//       "Start by describing what you want to build.",
//   },
// ]);

//   const [input, setInput] = useState("");
//   const [loading, setLoading] = useState(false);

//   const [showDetails, setShowDetails] = useState(false);
//   const [repairing, setRepairing] = useState(false);

//   const inputRef = useRef<HTMLInputElement>(null);
//   const endRef = useRef<HTMLDivElement>(null);

//   useEffect(() => {
//     if (open) inputRef.current?.focus();
//   }, [open]);

//   useEffect(() => {
//     endRef.current?.scrollIntoView({ behavior: "smooth" });
//   }, [messages, loading, repairing]);

//   const lastAssistantPayload = useMemo(() => {
//     for (let i = messages.length - 1; i >= 0; i--) {
//       const m = messages[i];
//       if (m.role === "assistant" && m.payload) return m.payload as AiChatResponse;
//     }
//     return null;
//   }, [messages]);

//   const lastDiagram = useMemo(() => {
//     const d = lastAssistantPayload?.diagram;
//     if (d && Array.isArray(d.nodes) && Array.isArray(d.edges)) return d;
//     return { nodes: [], edges: [] };
//   }, [lastAssistantPayload]);

//   const lastValidation = useMemo(() => {
//     const v = lastAssistantPayload?.validation;
//     if (v && typeof v.valid === "boolean" && Array.isArray(v.errors)) return v;
//     return { valid: true, errors: [] };
//   }, [lastAssistantPayload]);

//   const lastUserPrompt = useMemo(() => {
//     for (let i = messages.length - 1; i >= 0; i--) {
//       const m = messages[i];
//       if (m.role === "user") return m.content;
//     }
//     return "";
//   }, [messages]);

//   async function onSend() {
//     const text = input.trim();
//     if (!text || loading || repairing) return;

//     const nextMessages: UiMessage[] = [...messages, { role: "user", content: text }];
//     setMessages(nextMessages);
//     setInput("");
//     setLoading(true);

//     try {
//       const apiMessages: ChatMessage[] = nextMessages.map((m) => ({
//         role: m.role as "user" | "assistant",
//         content: m.content,
//       }));

//       const res = await sendChatMessage({
//         messages: apiMessages,
//         context: {
//           lastDiagram,
//           lastValidation,
//         },
//       });

//       setMessages((prev) => [
//         ...prev,
//         { role: "assistant", content: res.reply ?? "OK", payload: res },
//       ]);
//     } catch (e) {
//       setMessages((prev) => [
//         ...prev,
//         {
//           role: "assistant",
//           content: "Sorry—something went wrong. Please try again.",
//           payload: { error: String(e) },
//         },
//       ]);
//     } finally {
//       setLoading(false);
//     }
//   }

//   async function onFixDiagram() {
//     if (!lastAssistantPayload) return;

//     const diagram = lastAssistantPayload.diagram ?? { nodes: [], edges: [] };
//     const nodes = (diagram.nodes ?? []) as WamNode[];
//     const edges = (diagram.edges ?? []) as WamEdge[];
//     const errors = lastAssistantPayload.validation?.errors ?? [];

//     if (!lastUserPrompt) return;

//     setRepairing(true);
//     try {
//       const res = await repairDiagram({
//         userPrompt: lastUserPrompt,
//         diagram: { nodes, edges },
//         errors,
//       });

//       setMessages((prev) => [
//         ...prev,
//         { role: "assistant", content: res.reply ?? "OK", payload: res },
//       ]);
//     } catch (e) {
//       setMessages((prev) => [
//         ...prev,
//         {
//           role: "assistant",
//           content: "I couldn't repair the diagram right now. Please try again.",
//           payload: { error: String(e) },
//         },
//       ]);
//     } finally {
//       setRepairing(false);
//     }
//   }

//   const canOfferFix =
//     !!lastAssistantPayload &&
//     lastAssistantPayload.meta?.needsClarification !== true &&
//     lastAssistantPayload.validation?.valid === false;

//   if (!open) return null;

//   return (
//     <div className="chatOverlay" onClick={onClose}>
//       <div className="chatPanel" onClick={(e) => e.stopPropagation()}>
//         {/* Header */}
//         <div className="chatHeader">
//           <div className="chatTitle">Assistant</div>

//           <div className="chatHeaderRight">
//             <label className="chatToggle">
//               <input
//                 type="checkbox"
//                 checked={showDetails}
//                 onChange={(e) => setShowDetails(e.target.checked)}
//               />
//               Show details
//             </label>

//             <button className="chatClose" onClick={onClose} aria-label="Close chat" type="button">
//               ✕
//             </button>
//           </div>
//         </div>

//         {/* Messages */}
//         <div className="chatMessages">
//           {messages.map((m, idx) => (
//             <div key={idx} className={`chatRow ${m.role === "user" ? "right" : "left"}`}>
//               <div className={`bubble ${m.role}`}>{m.content}</div>
//             </div>
//           ))}

//           {(loading || repairing) && (
//             <div className="chatRow left">
//               <div className="bubble assistant">
//                 {repairing ? "Fixing diagram…" : "Generating the validated diagram…"}
//               </div>
//             </div>
//           )}

//           {canOfferFix && (
//             <div className="chatFixRow">
//               <button
//                 className="fixBtn"
//                 onClick={() => void onFixDiagram()}
//                 disabled={repairing || loading}
//                 type="button"
//               >
//                 Fix diagram to satisfy WAM rules
//               </button>
//             </div>
//           )}

//           {showDetails && lastAssistantPayload && (
//             <div className="detailsPanel">
//               <div className="detailsTitle">Latest response details</div>

//               <div className="section">
//                 <div className="sectionTitle">Validation</div>
//                 <div>
//                   Status:{" "}
//                   <span className="status">
//                     {lastAssistantPayload.validation?.valid ? "VALID ✅" : "INVALID ❌"}
//                   </span>
//                 </div>

//                 {!lastAssistantPayload.validation?.valid &&
//                   (lastAssistantPayload.validation?.errors?.length ?? 0) > 0 && (
//                     <ul className="errors">
//                       {lastAssistantPayload.validation?.errors?.map((e, i) => (
//                         <li key={i}>{e}</li>
//                       ))}
//                     </ul>
//                   )}
//               </div>

//               <div className="section">
//                 <div className="sectionTitle">Diagram</div>

//                 <div className="twoCols">
//                   <div>
//                     <div className="sectionTitleSmall">Nodes</div>
//                     <ul className="list">
//                       {(lastAssistantPayload.diagram?.nodes ?? []).map((n, i) => (
//                         <li key={i}>
//                           <b>{n.id}</b> : {n.type}
//                           {n.name ? ` (${n.name})` : ""}
//                         </li>
//                       ))}
//                       {(lastAssistantPayload.diagram?.nodes ?? []).length === 0 && <li>No nodes</li>}
//                     </ul>
//                   </div>

//                   <div>
//                     <div className="sectionTitleSmall">Edges</div>
//                     <ul className="list">
//                       {(lastAssistantPayload.diagram?.edges ?? []).map((e, i) => (
//                         <li key={i}>
//                           {e.type}: <b>{e.from}</b> → <b>{e.to}</b>
//                         </li>
//                       ))}
//                       {(lastAssistantPayload.diagram?.edges ?? []).length === 0 && <li>No edges</li>}
//                     </ul>
//                   </div>
//                 </div>
//               </div>

//               <div className="section">
//                 <div className="sectionTitle">Raw JSON</div>
//                 <pre className="rawJson">{JSON.stringify(lastAssistantPayload, null, 2)}</pre>
//               </div>
//             </div>
//           )}

//           <div ref={endRef} />
//         </div>

//         {/* Input */}
//         <div className="chatInputBar">
//           <label className="attachBtn" title="Attach" aria-label="Attach">
//             📎
//             <input type="file" className="fileInput" />
//           </label>

//           <input
//             ref={inputRef}
//             value={input}
//             onChange={(e) => setInput(e.target.value)}
//             onKeyDown={(e) => {
//               if (e.key === "Enter") void onSend();
//             }}
//             placeholder="Message to ArchiFlow…"
//             className="chatInput"
//           />

//           <button
//             onClick={() => void onSend()}
//             disabled={loading || repairing}
//             className="sendBtn"
//             type="button"
//           >
//             Send
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }
