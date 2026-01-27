// import React, { useCallback, useMemo, useRef, useState, useEffect } from "react";
// import ReactFlow, {
//   Background,
//   Controls,
//   MiniMap,
//   addEdge,
//   useEdgesState,
//   useNodesState,
//   ReactFlowProvider,
//   useReactFlow,
//   MarkerType,
//   ConnectionLineType,
//   type Connection,
//   type Edge,
//   type Node,
// } from "reactflow";
// import "reactflow/dist/style.css";

// import WamNode, { type WamNodeData } from "../Palette/WamNode";
// import "../Palette/WamNode.css";
// import "./MainCanvas.css";
// import type { WamElementType } from "../Palette/WamPalette";

// export type LinkTool = "legacy" | "invocation" | "trust";

// export type SelectedItem =
//   | null
//   | {
//       kind: "wam";
//       id: string;
//       wamType: WamElementType;
//       label: string;
//       rotation: number;
//       description: string;
//       props: Record<string, any>;
//       setLabel: (v: string) => void;
//       setRotation: (deg: number) => void;
//       setDescription: (v: string) => void;
//       setProp: (k: string, v: any) => void;
//     }
//   | {
//       kind: "link";
//       id: string;
//       linkType: LinkTool;
//       description: string;
//       props: Record<string, any>;
//       setDescription: (v: string) => void;
//       setProp: (k: string, v: any) => void;
//     };

// // ---- expected AI diagram shape (matches your ChatWidget usage) ----
// export type AiDiagram = {
//   nodes: Array<{
//     id: string;
//     type: string; // <-- CHANGED: AI may return unknown types (Realm/DataUnit/etc.)
//     name?: string;
//     label?: string;
//     description?: string;
//     props?: Record<string, any>;
//     position?: { x: number; y: number };
//   }>;
//   edges: Array<{
//     id?: string;
//     type: LinkTool;
//     from: string;
//     to: string;
//     description?: string;
//     props?: Record<string, any>;
//   }>;
// };

// type MainCanvasProps = {
//   activeLinkTool?: LinkTool;
//   onActivateLinkTool?: (tool: LinkTool) => void;
//   onSelectionChange?: (sel: SelectedItem) => void;
//   onModelChange?: (model: { nodes: Node[]; edges: Edge[] }) => void;
//   externalDiagram?: AiDiagram | null;
// };

// const initialNodes: Node[] = [];
// const initialEdges: Edge[] = [];

// /** Default machine-readable descriptive language for nodes */
// function defaultPropsFor(wamType: WamElementType): Record<string, any> {
//   switch (wamType) {
//     case "service":
//       return { endpoint: "", apiStyle: "REST", version: "1.0" };
//     case "aiService":
//       return {
//         endpoint: "",
//         apiStyle: "REST",
//         version: "1.0",
//         modelProvider: "",
//         modelName: "",
//         dataSensitivity: "medium",
//       };
//     case "application":
//       return { url: "", ownerTeam: "", technology: "" };
//     case "aiApplication":
//       return {
//         url: "",
//         ownerTeam: "",
//         technology: "",
//         aiFeatures: "",
//         dataSensitivity: "medium",
//         humanInTheLoop: false,
//       };
//     case "securityRealm":
//       return { ownerOrg: "", domain: "", publicFacing: false };
//     case "identityProvider":
//       return { tokenType: "SAML", issuer: "" };
//     case "dataProvider":
//       return { system: "", storageType: "" };
//     case "dataset":
//       return { system: "", storageType: "", classification: "internal" };
//     case "processUnit":
//       return { runtime: "", purpose: "" };
//     case "aiProcess":
//       return { runtime: "", purpose: "", pipelineType: "inference" };
//     default:
//       return {};
//   }
// }

// /** Default machine-readable descriptive language for edges */
// function defaultEdgePropsFor(linkType: LinkTool): Record<string, any> {
//   switch (linkType) {
//     case "invocation":
//       return { protocol: "HTTPS", auth: "None", encrypted: true };
//     case "trust":
//       return { trustType: "tokenAcceptance", notes: "" };
//     case "legacy":
//       return { adapter: "", notes: "" };
//     default:
//       return {};
//   }
// }

// function makeEdge(
//   linkType: LinkTool,
//   source: string,
//   target: string,
//   sourceHandle?: string | null,
//   targetHandle?: string | null,
//   offset?: number,
//   idOverride?: string
// ): Edge {
//   const isTrust = linkType === "trust";
//   const isInvocation = linkType === "invocation";

//   return {
//     id: idOverride ?? `e_${crypto.randomUUID()}`,
//     source,
//     target,
//     sourceHandle: sourceHandle ?? undefined,
//     targetHandle: targetHandle ?? undefined,
//     type: "smoothstep",
//     pathOptions: offset ? { offset } : undefined,
//     interactionWidth: 20,

//     markerEnd: isInvocation
//       ? { type: MarkerType.ArrowClosed, color: "#111827" }
//       : isTrust
//       ? { type: MarkerType.Arrow, color: "#111827" }
//       : undefined,

//     label: isTrust ? "Trust" : undefined,
//     labelBgPadding: [6, 3],
//     labelBgBorderRadius: 6,
//     labelBgStyle: { fill: "rgba(255,255,255,0.9)" },
//     labelStyle: { fill: "#111827", fontSize: 8, fontWeight: 200 },

//     style: { strokeWidth: 2, stroke: "#111827" },

//     data: {
//       linkType,
//       description: "",
//       props: defaultEdgePropsFor(linkType),
//     },

//     className: `edge-${linkType}`,
//   };
// }

// function getNodeIdUnderPointer(clientX: number, clientY: number): string | null {
//   const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
//   if (!el) return null;
//   const nodeEl = el.closest?.(".react-flow__node") as HTMLElement | null;
//   return nodeEl?.dataset?.id ?? null;
// }

// /**
//  * If we don't set sourceHandle/targetHandle on AI edges,
//  * ReactFlow chooses defaults and routing can look like the "rails" issue.
//  */
// function pickHandlesForEdge(
//   fromPos: { x: number; y: number },
//   toPos: { x: number; y: number }
// ): { sourceHandle: string; targetHandle: string } {
//   const dx = toPos.x - fromPos.x;
//   const dy = toPos.y - fromPos.y;

//   if (Math.abs(dx) >= Math.abs(dy)) {
//     if (dx >= 0) return { sourceHandle: "sRight", targetHandle: "tLeft" };
//     return { sourceHandle: "sLeft", targetHandle: "tRight" };
//   }

//   if (dy >= 0) return { sourceHandle: "sBottom", targetHandle: "tTop" };
//   return { sourceHandle: "sTop", targetHandle: "tBottom" };
// }

// /**
//  * Normalize AI node types into your supported WamElementType values.
//  * - Realm/Relam -> securityRealm
//  * - DataUnit/Database/DB -> dataset
//  * - Unknown -> application (fallback) but label will show the unknown type
//  */
// function normalizeAiType(rawType: unknown): { wamType: WamElementType; labelIfUnknown?: string } {
//   const original = String(rawType ?? "").trim();
//   const t = original.toLowerCase();

//   // Security Realm (including typo)
//   if (t === "realm" || t === "relam" || t === "securityrealm" || t.includes("security realm")) {
//     return { wamType: "securityRealm" };
//   }

//   // DataUnit / Database synonyms
//   if (t === "dataunit" || t === "data unit" || t.includes("data unit") || t === "database" || t === "db") {
//     return { wamType: "dataset", labelIfUnknown: original };
//   }

//   // Other common synonyms
//   if (t === "dataprovider" || t === "data provider") return { wamType: "dataProvider" };
//   if (t === "identityprovider" || t === "identity provider" || t === "idp") return { wamType: "identityProvider" };

//   // Exact supported names (case-insensitive)
//   if (t === "service") return { wamType: "service" };
//   if (t === "aiservice" || t === "ai service") return { wamType: "aiService" };
//   if (t === "application") return { wamType: "application" };
//   if (t === "aiapplication" || t === "ai application") return { wamType: "aiApplication" };
//   if (t === "dataset") return { wamType: "dataset" };
//   if (t === "processunit" || t === "process unit" || t === "processingunit" || t === "processing unit")
//     return { wamType: "processUnit" };
//   if (t === "aiprocess" || t === "ai process") return { wamType: "aiProcess" };

//   // Fallback: still render a shape
//   return { wamType: "application", labelIfUnknown: original || "Unknown" };
// }

// function mapAiDiagramToCanvas(diagram: AiDiagram): { nodes: Node<WamNodeData>[]; edges: Edge[] } {
//   // 1) Normalize all node types first, and keep a lookup
//   const normById = new Map<string, { wamType: WamElementType; labelIfUnknown?: string }>();
//   for (const n of diagram.nodes ?? []) {
//     normById.set(n.id, normalizeAiType(n.type));
//   }

//   // 2) Build containment map from Contains edges: childId -> realmId
//   // Only accept Contains where FROM is a Realm-type node
//   const parentByChild = new Map<string, string>();
//   for (const e of diagram.edges ?? []) {
//     if (String(e.type).toLowerCase() !== "contains") continue;
//     if (!e.from || !e.to) continue;

//     const fromNorm = normById.get(e.from);
//     if (fromNorm?.wamType === "securityRealm") {
//       parentByChild.set(e.to, e.from);
//     }
//   }

//   // 3) Create node objects
//   // - Realms are large containers
//   // - Children use parentNode + extent:"parent" and positions become RELATIVE to parent
//   const realmIds = new Set<string>();
//   for (const [id, norm] of normById.entries()) {
//     if (norm.wamType === "securityRealm") realmIds.add(id);
//   }

//   // helper: give children positions inside their realm
//   const childIndexInRealm = new Map<string, number>();
//   function nextChildPos(realmId: string) {
//     const i = childIndexInRealm.get(realmId) ?? 0;
//     childIndexInRealm.set(realmId, i + 1);

//     // simple grid layout inside realm
//     const cols = 3;
//     const cellW = 180;
//     const cellH = 140;

//     const x = 40 + (i % cols) * cellW;
//     const y = 60 + Math.floor(i / cols) * cellH;
//     return { x, y };
//   }

//   const nodes: Node<WamNodeData>[] = (diagram.nodes ?? []).map((n, idx) => {
//     const norm = normById.get(n.id) ?? normalizeAiType(n.type);

//     const label = n.label ?? n.name ?? norm.labelIfUnknown ?? String(n.type ?? "");

//     const isRealm = norm.wamType === "securityRealm";
//     const parent = parentByChild.get(n.id);

//     // REALM nodes: keep absolute positions
//     // CHILD nodes: position must be relative to parent realm
//     const position =
//       parent && !isRealm
//         ? (n.position ?? nextChildPos(parent))
//         : n.position ??
//           ({
//             x: 80 + (idx % 3) * 420,
//             y: 80 + Math.floor(idx / 3) * 360,
//           } as const);

//     return {
//       id: n.id,
//       type: "wam",
//       position,

//       // THIS is what makes it visually "inside" the container:
//       parentNode: parent && !isRealm ? parent : undefined,
//       extent: parent && !isRealm ? "parent" : undefined,

//       data: {
//         label,
//         wamType: norm.wamType,
//         rotation: 0,
//         description: n.description ?? "",
//         props: { ...defaultPropsFor(norm.wamType), ...(n.props ?? {}) },
//       },

//       // Make realm large enough to actually contain children
//       style: isRealm
//         ? { width: 620, height: 360 } // adjust as you like
//         : undefined,

//       connectable: true,
//     };
//   });

//   // IMPORTANT: ReactFlow expects parent nodes to appear before child nodes.
//   nodes.sort((a, b) => {
//     const aIsChild = !!a.parentNode;
//     const bIsChild = !!b.parentNode;
//     if (aIsChild === bIsChild) return 0;
//     return aIsChild ? 1 : -1;
//   });

//   // 4) Build edges
//   // Usually you do NOT want to draw Contains edges as visible lines
//   const pos = new Map<string, { x: number; y: number }>();
//   nodes.forEach((n) => pos.set(n.id, n.position));

//   const edges: Edge[] = (diagram.edges ?? [])
//     .filter((e) => String(e.type).toLowerCase() !== "contains") // hide container edges
//     .map((e) => {
//       const fromPos = pos.get(e.from) ?? { x: 0, y: 0 };
//       const toPos = pos.get(e.to) ?? { x: 0, y: 0 };

//       const { sourceHandle, targetHandle } = pickHandlesForEdge(fromPos, toPos);

//       return {
//         ...makeEdge(e.type, e.from, e.to, sourceHandle, targetHandle, undefined, e.id),
//         data: {
//           linkType: e.type,
//           description: e.description ?? "",
//           props: { ...defaultEdgePropsFor(e.type), ...(e.props ?? {}) },
//         },
//       };
//     });

//   return { nodes, edges };
// }

// function CanvasInner({
//   activeLinkTool = "legacy",
//   onActivateLinkTool,
//   onSelectionChange,
//   onModelChange,
//   externalDiagram,
// }: MainCanvasProps) {
//   const wrapperRef = useRef<HTMLDivElement | null>(null);
//   const { screenToFlowPosition, fitView } = useReactFlow();

//   const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
//   const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

//   useEffect(() => {
//     onModelChange?.({ nodes, edges });
//   }, [nodes, edges, onModelChange]);

//   const nodeTypes = useMemo(() => ({ wam: WamNode }), []);

//   useEffect(() => {
//     if (!externalDiagram) return;
//     const mapped = mapAiDiagramToCanvas(externalDiagram);
//     setNodes(mapped.nodes);
//     setEdges(mapped.edges);

//     setTimeout(() => {
//       try {
//         fitView({ padding: 0.2 });
//       } catch {
//         // ignore
//       }
//     }, 0);
//   }, [externalDiagram, fitView, setEdges, setNodes]);

//   const [pendingLink, setPendingLink] = useState<{
//     linkType: LinkTool;
//     sourceId: string | null;
//   } | null>(null);

//   const [relationMenuNodeId, setRelationMenuNodeId] = useState<string | null>(null);

//   const connectionLineStyle = useMemo(() => ({ strokeWidth: 2, stroke: "#111827" }), []);

//   const onConnect = useCallback(
//     (params: Connection) => {
//       if (!params.source || !params.target) return;

//       setEdges((eds) => {
//         const parallelCount = eds.filter(
//           (x) =>
//             (x.source === params.source && x.target === params.target) ||
//             (x.source === params.target && x.target === params.source)
//         ).length;

//         const offset = parallelCount ? 20 * parallelCount : 0;

//         return addEdge(
//           makeEdge(activeLinkTool, params.source!, params.target!, params.sourceHandle, params.targetHandle, offset),
//           eds
//         );
//       });
//     },
//     [activeLinkTool, setEdges]
//   );

//   const onDragOver = useCallback((event: React.DragEvent) => {
//     event.preventDefault();
//     event.dataTransfer.dropEffect = "move";
//   }, []);

//   const onDrop = useCallback(
//     (event: React.DragEvent) => {
//       event.preventDefault();

//       const wamType = (event.dataTransfer.getData("application/reactflow") as WamElementType | "")!;
//       if (!wamType) return;

//       const bounds = wrapperRef.current?.getBoundingClientRect();
//       if (!bounds) return;

//       if (wamType === "legacy" || wamType === "invocation" || wamType === "trust") {
//         onActivateLinkTool?.(wamType);

//         const hitId = getNodeIdUnderPointer(event.clientX, event.clientY);

//         setNodes((nds) => nds.map((n) => ({ ...n, selected: false })));
//         setEdges((eds) => eds.map((e) => ({ ...e, selected: false })));

//         setPendingLink({
//           linkType: wamType,
//           sourceId: hitId,
//         });

//         setRelationMenuNodeId(null);
//         return;
//       }

//       const position = screenToFlowPosition({
//         x: event.clientX - bounds.left,
//         y: event.clientY - bounds.top,
//       });

//       const label = event.dataTransfer.getData("wam/label") || wamType;

//       const newNode: Node<WamNodeData> = {
//         id: `node_${crypto.randomUUID()}`,
//         type: "wam",
//         position,
//         data: {
//           label,
//           wamType,
//           rotation: 0,
//           description: "",
//           props: defaultPropsFor(wamType),
//         },
//         connectable: true,
//       };

//       setNodes((nds) => nds.concat(newNode));
//     },
//     [onActivateLinkTool, screenToFlowPosition, setNodes, setEdges]
//   );

//   const startRelationFromNode = useCallback(
//     (nodeId: string, linkType: LinkTool) => {
//       onActivateLinkTool?.(linkType);
//       setPendingLink({ linkType, sourceId: nodeId });
//       setRelationMenuNodeId(null);
//     },
//     [onActivateLinkTool]
//   );

//   const onNodeClick = useCallback(
//     (_evt: any, node: Node) => {
//       if (pendingLink) {
//         if (!pendingLink.sourceId) {
//           setPendingLink({ ...pendingLink, sourceId: node.id });
//           return;
//         }

//         if (node.id !== pendingLink.sourceId) {
//           setEdges((eds) => addEdge(makeEdge(pendingLink.linkType, pendingLink.sourceId!, node.id), eds));
//         }

//         setPendingLink(null);
//         return;
//       }

//       setRelationMenuNodeId(node.id);

//       if (node.type === "wam") {
//         const data = node.data as WamNodeData;
//         const label = data.label ?? "";
//         const rotation = data.rotation ?? 0;
//         const description = data.description ?? "";
//         const props = (data.props ?? {}) as Record<string, any>;

//         onSelectionChange?.({
//           kind: "wam",
//           id: node.id,
//           wamType: data.wamType,
//           label,
//           rotation,
//           description,
//           props,

//           setLabel: (v) =>
//             setNodes((nds) => nds.map((x) => (x.id === node.id ? { ...x, data: { ...x.data, label: v } } : x))),

//           setRotation: (deg) =>
//             setNodes((nds) => nds.map((x) => (x.id === node.id ? { ...x, data: { ...x.data, rotation: deg } } : x))),

//           setDescription: (v) =>
//             setNodes((nds) =>
//               nds.map((x) => (x.id === node.id ? { ...x, data: { ...x.data, description: v } } : x))
//             ),

//           setProp: (k, v) =>
//             setNodes((nds) =>
//               nds.map((x) =>
//                 x.id === node.id
//                   ? {
//                       ...x,
//                       data: {
//                         ...x.data,
//                         props: { ...((x.data as any).props ?? {}), [k]: v },
//                       },
//                     }
//                   : x
//               )
//             ),
//         });
//       } else {
//         onSelectionChange?.(null);
//       }
//     },
//     [pendingLink, onSelectionChange, setEdges, setNodes]
//   );

//   const onEdgeClick = useCallback(
//     (_evt: any, edge: Edge) => {
//       const linkType = (edge.data as any)?.linkType as LinkTool | undefined;
//       if (!linkType) return;

//       const description = ((edge.data as any)?.description ?? "") as string;
//       const props = (((edge.data as any)?.props ?? {}) as Record<string, any>);

//       setRelationMenuNodeId(null);

//       onSelectionChange?.({
//         kind: "link",
//         id: edge.id,
//         linkType,
//         description,
//         props,

//         setDescription: (v) =>
//           setEdges((eds) => eds.map((e) => (e.id === edge.id ? { ...e, data: { ...(e.data as any), description: v } } : e))),

//         setProp: (k, v) =>
//           setEdges((eds) =>
//             eds.map((e) =>
//               e.id === edge.id
//                 ? {
//                     ...e,
//                     data: {
//                       ...(e.data as any),
//                       props: { ...(((e.data as any)?.props ?? {}) as any), [k]: v },
//                     },
//                   }
//                 : e
//             )
//           ),
//       });
//     },
//     [onSelectionChange, setEdges]
//   );

//   const onPaneClick = useCallback(() => {
//     if (pendingLink) setPendingLink(null);
//     setRelationMenuNodeId(null);
//     onSelectionChange?.(null);
//   }, [pendingLink, onSelectionChange]);

//   const nodesWithUi = useMemo(() => {
//     return nodes.map((n) => {
//       if (n.type !== "wam") return n;

//       const isMenuOpen = relationMenuNodeId === n.id;

//       return {
//         ...n,
//         className: pendingLink?.sourceId && n.id === pendingLink.sourceId ? "nodePendingSource" : n.className,
//         data: {
//           ...(n.data as any),
//           showRelationMenu: isMenuOpen,
//           onPickRelation: (linkType: LinkTool) => startRelationFromNode(n.id, linkType),
//         },
//       };
//     });
//   }, [nodes, pendingLink?.sourceId, relationMenuNodeId, startRelationFromNode]);

//   return (
//     <div ref={wrapperRef} className="rfWrapper">
//       {pendingLink && <div className="pendingBadge">{pendingLink.linkType.toUpperCase()} selected — click 2 elements</div>}

//       <ReactFlow
//         nodes={nodesWithUi}
//         edges={edges}
//         nodeTypes={nodeTypes}
//         onNodesChange={onNodesChange}
//         onEdgesChange={onEdgesChange}
//         onConnect={onConnect}
//         onNodeClick={onNodeClick}
//         onEdgeClick={onEdgeClick}
//         onPaneClick={onPaneClick}
//         onDrop={onDrop}
//         onDragOver={onDragOver}
//         nodesConnectable
//         fitView
//         fitViewOptions={{ padding: 0.2 }}
//         panOnScroll
//         zoomOnScroll
//         zoomOnPinch
//         selectionOnDrag
//         snapToGrid
//         snapGrid={[16, 16]}
//         connectionLineType={ConnectionLineType.SmoothStep}
//         connectionLineStyle={connectionLineStyle}
//       >
//         <Background gap={16} size={1} />
//         <MiniMap pannable zoomable />
//         <Controls position="bottom-right" />
//       </ReactFlow>
//     </div>
//   );
// }

// export default function MainCanvas(props: MainCanvasProps) {
//   return (
//     <ReactFlowProvider>
//       <CanvasInner {...props} />
//     </ReactFlowProvider>
//   );
// }
// frontend/src/Canvas/MainCanvas.tsx

// frontend/src/components/Canvas/MainCanvas.tsx
import React, { useCallback, useMemo, useRef, useState, useEffect } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useEdgesState,
  useNodesState,
  ReactFlowProvider,
  useReactFlow,
  MarkerType,
  ConnectionLineType,
  type Connection,
  type Edge,
  type Node,
  
} from "reactflow";
import "reactflow/dist/style.css";

import WamNode, { type WamNodeData } from "../Palette/WamNode";
import "../Palette/WamNode.css";
import "./MainCanvas.css";
import type { WamElementType } from "../Palette/WamPalette";

export type LinkTool = "legacy" | "invocation" | "trust";

export type SelectedItem =
  | null
  | {
      kind: "wam";
      id: string;
      wamType: WamElementType;
      label: string;
      rotation: number;
      description: string;
      props: Record<string, any>;
      setLabel: (v: string) => void;
      setRotation: (deg: number) => void;
      setDescription: (v: string) => void;
      setProp: (k: string, v: any) => void;
    }
  | {
      kind: "link";
      id: string;
      linkType: LinkTool;
      description: string;
      props: Record<string, any>;
      setDescription: (v: string) => void;
      setProp: (k: string, v: any) => void;
    };

// ---- expected AI diagram shape ----
export type AiDiagram = {
  nodes: Array<{
    id: string;
    type: string;
    name?: string;
    label?: string;
    description?: string;
    props?: Record<string, any>;
    position?: { x: number; y: number };
  }>;
  edges: Array<{
    id?: string;
    type: string;
    from: string;
    to: string;
    description?: string;
    props?: Record<string, any>;
  }>;
};

type MainCanvasProps = {
  activeLinkTool?: LinkTool;
  onActivateLinkTool?: (tool: LinkTool) => void;
  onSelectionChange?: (sel: SelectedItem) => void;
  onModelChange?: (model: { nodes: Node[]; edges: Edge[] }) => void;
  externalDiagram?: AiDiagram | null;
};

const initialNodes: Node[] = [];
const initialEdges: Edge[] = [];

/** Default props for nodes */
function defaultPropsFor(wamType: WamElementType): Record<string, any> {
  switch (wamType) {
    case "service":
      return { endpoint: "", apiStyle: "REST", version: "1.0" };
    case "aiService":
      return {
        endpoint: "",
        apiStyle: "REST",
        version: "1.0",
        modelProvider: "",
        modelName: "",
        dataSensitivity: "medium",
      };
    case "application":
      return { url: "", ownerTeam: "", technology: "" };
    case "aiApplication":
      return {
        url: "",
        ownerTeam: "",
        technology: "",
        aiFeatures: "",
        dataSensitivity: "medium",
        humanInTheLoop: false,
      };
    case "securityRealm":
      return { ownerOrg: "", domain: "", publicFacing: false };
    case "identityProvider":
      return { tokenType: "SAML", issuer: "" };
    case "dataProvider":
      return { system: "", storageType: "" };
    case "dataset":
      return { system: "", storageType: "", classification: "internal" };
    case "processUnit":
      return { runtime: "", purpose: "" };
    case "aiProcess":
      return { runtime: "", purpose: "", pipelineType: "inference" };
    default:
      return {};
  }
}

/** Default props for edges */
function defaultEdgePropsFor(linkType: LinkTool): Record<string, any> {
  switch (linkType) {
    case "invocation":
      return { protocol: "HTTPS", auth: "None", encrypted: true };
    case "trust":
      return { trustType: "tokenAcceptance", notes: "" };
    case "legacy":
      return { adapter: "", notes: "" };
    default:
      return {};
  }
}

function makeEdge(
  linkType: LinkTool,
  source: string,
  target: string,
  sourceHandle?: string | null,
  targetHandle?: string | null,
  _offset?: number,
  idOverride?: string
): Edge {
  const isTrust = linkType === "trust";
  const isInvocation = linkType === "invocation";

  return {
    id: idOverride ?? `e_${crypto.randomUUID()}`,
    source,
    target,
    sourceHandle: sourceHandle ?? undefined,
    targetHandle: targetHandle ?? undefined,
    type: "smoothstep",

    markerEnd: isInvocation
      ? { type: MarkerType.ArrowClosed, color: "#111827" }
      : isTrust
      ? { type: MarkerType.Arrow, color: "#111827" }
      : undefined,

    label: isTrust ? "Trust" : undefined,
    labelBgPadding: [6, 3],
    labelBgBorderRadius: 6,
    labelBgStyle: { fill: "rgba(255,255,255,0.9)" },
    labelStyle: { fill: "#111827", fontSize: 8, fontWeight: 200 },

    style: { strokeWidth: 2, stroke: "#111827" },

    data: {
      linkType,
      description: "",
      props: defaultEdgePropsFor(linkType),
    },

    className: `edge-${linkType}`,
  };
}

function getNodeIdUnderPointer(clientX: number, clientY: number): string | null {
  const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
  if (!el) return null;
  const nodeEl = el.closest?.(".react-flow__node") as HTMLElement | null;
  return nodeEl?.dataset?.id ?? null;
}

function pickHandlesForEdge(
  fromPos: { x: number; y: number },
  toPos: { x: number; y: number }
): { sourceHandle: string; targetHandle: string } {
  const dx = toPos.x - fromPos.x;
  const dy = toPos.y - fromPos.y;

  if (Math.abs(dx) >= Math.abs(dy)) {
    if (dx >= 0) return { sourceHandle: "sRight", targetHandle: "tLeft" };
    return { sourceHandle: "sLeft", targetHandle: "tRight" };
  }

  if (dy >= 0) return { sourceHandle: "sBottom", targetHandle: "tTop" };
  return { sourceHandle: "sTop", targetHandle: "tBottom" };
}

function normalizeAiEdgeType(raw: unknown): LinkTool {
  const t = String(raw ?? "").trim().toLowerCase();
  if (t === "invocation") return "invocation";
  if (t === "trust") return "trust";
  if (t === "legacy") return "legacy";
  return "legacy";
}

function normalizeAiType(rawType: unknown): { wamType: WamElementType; labelIfUnknown?: string } {
  const original = String(rawType ?? "").trim();
  const t = original.toLowerCase();

  if (t === "realm" || t === "relam" || t === "securityrealm" || t.includes("security realm")) {
    return { wamType: "securityRealm" };
  }

  // IMPORTANT: data provider + dataset only (no DataUnit)
  if (t === "dataprovider" || t === "data provider" || t.includes("data provider")) {
    return { wamType: "dataProvider" };
  }
  if (t === "dataset" || t === "data set" || t.includes("dataset") || t === "database" || t === "db") {
    return { wamType: "dataset", labelIfUnknown: original };
  }

  if (t === "identityprovider" || t === "identity provider" || t === "idp") return { wamType: "identityProvider" };
  if (t === "service") return { wamType: "service" };
  if (t === "aiservice" || t === "ai service") return { wamType: "aiService" };
  if (t === "application") return { wamType: "application" };
  if (t === "aiapplication" || t === "ai application") return { wamType: "aiApplication" };
  if (t === "processunit" || t === "process unit" || t === "processingunit" || t === "processing unit")
    return { wamType: "processUnit" };
  if (t === "aiprocess" || t === "ai process") return { wamType: "aiProcess" };

  return { wamType: "application", labelIfUnknown: original || "Unknown" };
}

function mapAiDiagramToCanvas(diagram: AiDiagram): { nodes: Node<WamNodeData>[]; edges: Edge[] } {
  const normById = new Map<string, { wamType: WamElementType; labelIfUnknown?: string }>();
  for (const n of diagram.nodes ?? []) {
    normById.set(n.id, normalizeAiType(n.type));
  }

  // Contains edges: child -> realm
  const parentByChild = new Map<string, string>();
  for (const e of diagram.edges ?? []) {
    if (String(e.type).trim().toLowerCase() !== "contains") continue;
    if (!e.from || !e.to) continue;

    const fromNorm = normById.get(e.from);
    if (fromNorm?.wamType === "securityRealm") {
      parentByChild.set(e.to, e.from);
    }
  }

  const childIndexInRealm = new Map<string, number>();
  function nextChildPos(realmId: string) {
    const i = childIndexInRealm.get(realmId) ?? 0;
    childIndexInRealm.set(realmId, i + 1);

    const cols = 3;
    const cellW = 180;
    const cellH = 140;

    const x = 60 + (i % cols) * cellW;
    const y = 80 + Math.floor(i / cols) * cellH;
    return { x, y };
  }

  const nodes: Node<WamNodeData>[] = (diagram.nodes ?? []).map((n, idx) => {
    const norm = normById.get(n.id) ?? normalizeAiType(n.type);
    const label = n.label ?? n.name ?? norm.labelIfUnknown ?? String(n.type ?? "");

    const isRealm = norm.wamType === "securityRealm";
    const parent = parentByChild.get(n.id);

    const position =
      parent && !isRealm
        ? (n.position ?? nextChildPos(parent))
        : n.position ??
          ({
            x: 80 + (idx % 3) * 420,
            y: 80 + Math.floor(idx / 3) * 360,
          } as const);

    return {
      id: n.id,
      type: "wam",
      position,
      parentNode: parent && !isRealm ? parent : undefined,
      extent: parent && !isRealm ? ("parent" as any) : undefined,
      data: {
        label,
        wamType: norm.wamType,
        rotation: 0,
        description: n.description ?? "",
        props: { ...defaultPropsFor(norm.wamType), ...(n.props ?? {}) },
      },
      style: isRealm ? { width: 720, height: 420 } : undefined,
      connectable: true,
    };
  });

  // Parents before children
  nodes.sort((a, b) => {
    const aIsChild = !!a.parentNode;
    const bIsChild = !!b.parentNode;
    if (aIsChild === bIsChild) return 0;
    return aIsChild ? 1 : -1;
  });

  const pos = new Map<string, { x: number; y: number }>();
  nodes.forEach((n) => pos.set(n.id, n.position));

  const edges: Edge[] = (diagram.edges ?? [])
    .filter((e) => String(e.type).trim().toLowerCase() !== "contains")
    .map((e) => {
      const linkType = normalizeAiEdgeType(e.type);

      const fromPos = pos.get(e.from) ?? { x: 0, y: 0 };
      const toPos = pos.get(e.to) ?? { x: 0, y: 0 };
      const { sourceHandle, targetHandle } = pickHandlesForEdge(fromPos, toPos);

      return {
        ...makeEdge(linkType, e.from, e.to, sourceHandle, targetHandle, undefined, e.id),
        data: {
          linkType,
          description: e.description ?? "",
          props: { ...defaultEdgePropsFor(linkType), ...(e.props ?? {}) },
        },
      };
    });

  return { nodes, edges };
}

/** Find realm under an absolute position (absolute = flow coords) */
function getRealmAtPosition(
  absPos: { x: number; y: number },
  nodes: Node[]
): { id: string; x: number; y: number; w: number; h: number } | null {
  const realms = nodes
    .filter((n) => n?.type === "wam" && (n as any)?.data?.wamType === "securityRealm")
    .map((r) => {
      const w = ((r.style as any)?.width ?? 720) as number;
      const h = ((r.style as any)?.height ?? 420) as number;
      return { id: r.id, x: r.position.x, y: r.position.y, w, h };
    });

  // top-most first
  for (let i = realms.length - 1; i >= 0; i--) {
    const r = realms[i];
    const inside = absPos.x >= r.x && absPos.x <= r.x + r.w && absPos.y >= r.y && absPos.y <= r.y + r.h;
    if (inside) return r;
  }
  return null;
}

/** Convert a node's relative position into absolute flow coords */
function absPosOf(node: Node, all: Node[]): { x: number; y: number } {
  if (!node.parentNode) return { x: node.position.x, y: node.position.y };
  const parent = all.find((n) => n.id === node.parentNode);
  if (!parent) return { x: node.position.x, y: node.position.y };
  return {
    x: parent.position.x + node.position.x,
    y: parent.position.y + node.position.y,
  };
}

function sortParentsBeforeChildren(list: Node[]): Node[] {
  const next = [...list];
  next.sort((a, b) => {
    const aIsChild = !!(a as any).parentNode;
    const bIsChild = !!(b as any).parentNode;
    if (aIsChild === bIsChild) return 0;
    return aIsChild ? 1 : -1;
  });
  return next;
}

function CanvasInner({
  activeLinkTool = "legacy",
  onActivateLinkTool,
  onSelectionChange,
  onModelChange,
  externalDiagram,
}: MainCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    onModelChange?.({ nodes, edges });
  }, [nodes, edges, onModelChange]);

  const nodeTypes = useMemo(() => ({ wam: WamNode }), []);

  useEffect(() => {
    if (!externalDiagram) return;
    const mapped = mapAiDiagramToCanvas(externalDiagram);
    setNodes(mapped.nodes);
    setEdges(mapped.edges);

    setTimeout(() => {
      try {
        fitView({ padding: 0.2 });
      } catch {
        // ignore
      }
    }, 0);
  }, [externalDiagram, fitView, setEdges, setNodes]);

  const [pendingLink, setPendingLink] = useState<{
    linkType: LinkTool;
    sourceId: string | null;
  } | null>(null);

  const [relationMenuNodeId, setRelationMenuNodeId] = useState<string | null>(null);

  const connectionLineStyle = useMemo(() => ({ strokeWidth: 2, stroke: "#111827" }), []);

  const onConnect = useCallback(
    (params: Connection) => {
      if (!params.source || !params.target) return;

      setEdges((eds) => {
        const parallelCount = eds.filter(
          (x) =>
            (x.source === params.source && x.target === params.target) ||
            (x.source === params.target && x.target === params.source)
        ).length;

        const offset = parallelCount ? 20 * parallelCount : 0;

        return addEdge(
          makeEdge(activeLinkTool, params.source!, params.target!, params.sourceHandle, params.targetHandle, offset),
          eds
        );
      });
    },
    [activeLinkTool, setEdges]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const wamType = (event.dataTransfer.getData("application/reactflow") as WamElementType | "")!;
      if (!wamType) return;

      const bounds = wrapperRef.current?.getBoundingClientRect();
      if (!bounds) return;

      // relationship tool drop
      if (wamType === "legacy" || wamType === "invocation" || wamType === "trust") {
        onActivateLinkTool?.(wamType);

        const hitId = getNodeIdUnderPointer(event.clientX, event.clientY);

        setNodes((nds) => nds.map((n) => ({ ...n, selected: false })));
        setEdges((eds) => eds.map((e) => ({ ...e, selected: false })));

        setPendingLink({
          linkType: wamType,
          sourceId: hitId,
        });

        setRelationMenuNodeId(null);
        return;
      }

      const positionAbs = screenToFlowPosition({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });

      const label = event.dataTransfer.getData("wam/label") || wamType;

      setNodes((nds) => {
        const isRealm = wamType === "securityRealm";
        const realmStyle = isRealm ? ({ width: 720, height: 420 } as any) : undefined;

        const hitRealm = !isRealm ? getRealmAtPosition(positionAbs, nds as any) : null;
        const relPos = hitRealm ? { x: positionAbs.x - hitRealm.x, y: positionAbs.y - hitRealm.y } : positionAbs;

        const newNode: Node<WamNodeData> = {
          id: `node_${crypto.randomUUID()}`,
          type: "wam",
          position: relPos,
          parentNode: hitRealm ? hitRealm.id : undefined,
          extent: hitRealm ? ("parent" as any) : undefined,

          style: realmStyle,
          data: {
            label,
            wamType,
            rotation: 0,
            description: "",
            props: defaultPropsFor(wamType),
          },
          connectable: true,
        };

        return sortParentsBeforeChildren(nds.concat(newNode));
      });
    },
    [onActivateLinkTool, screenToFlowPosition, setNodes, setEdges]
  );

  /**
   * ✅ FIX containment state when user DRAGS a node into/out of a realm.
   * This is what stops the "must be contained" error after you move elements.
   */
  const onNodeDragStop = useCallback(
    (_evt: any, node: Node) => {
      const nAny = node as any;
      if (nAny?.data?.wamType === "securityRealm") return;

      setNodes((nds) => {
        const current = nds.find((x) => x.id === node.id);
        if (!current) return nds;

        const abs = absPosOf(current, nds);
        const hit = getRealmAtPosition(abs, nds);

        // dropped inside realm => set parent + make position relative
        if (hit) {
          const rel = { x: abs.x - hit.x, y: abs.y - hit.y };

          const updated = nds.map((x) => {
            if (x.id !== node.id) return x;
            return {
              ...x,
              parentNode: hit.id,
              extent: "parent" as any,
              position: rel,
            };
          });

          return sortParentsBeforeChildren(updated as Node[]);
        }

        // dropped outside => remove parent + make absolute
        const updated = nds.map((x) => {
          if (x.id !== node.id) return x;
          return {
            ...x,
            parentNode: undefined,
            extent: undefined,
            position: abs,
          };
        });

        return sortParentsBeforeChildren(updated as Node[]);
      });
    },
    [setNodes]
  );

  const startRelationFromNode = useCallback(
    (nodeId: string, linkType: LinkTool) => {
      onActivateLinkTool?.(linkType);
      setPendingLink({ linkType, sourceId: nodeId });
      setRelationMenuNodeId(null);
    },
    [onActivateLinkTool]
  );

  const onNodeClick = useCallback(
    (evt: any, node: Node) => {
      evt?.stopPropagation?.();

      if (pendingLink) {
        if (!pendingLink.sourceId) {
          setPendingLink({ ...pendingLink, sourceId: node.id });
          return;
        }

        if (node.id !== pendingLink.sourceId) {
          setEdges((eds) => addEdge(makeEdge(pendingLink.linkType, pendingLink.sourceId!, node.id), eds));
        }

        setPendingLink(null);
        return;
      }

      const n = node as Node<WamNodeData>;
      const data = n.data as WamNodeData;

      // ✅ show shortcut menu (Legacy / Invocation / Trust)
      setRelationMenuNodeId(node.id);

      onSelectionChange?.({
        kind: "wam",
        id: n.id,
        wamType: data.wamType,
        label: data.label,
        rotation: data.rotation ?? 0,
        description: data.description ?? "",
        props: data.props ?? {},
        setLabel: (v) =>
          setNodes((nds) =>
            nds.map((x) => (x.id === n.id ? { ...x, data: { ...(x.data as any), label: v } } : x))
          ),
        setRotation: (deg) =>
          setNodes((nds) =>
            nds.map((x) => (x.id === n.id ? { ...x, data: { ...(x.data as any), rotation: deg } } : x))
          ),
        setDescription: (v) =>
          setNodes((nds) =>
            nds.map((x) => (x.id === n.id ? { ...x, data: { ...(x.data as any), description: v } } : x))
          ),
        setProp: (k, v) =>
          setNodes((nds) =>
            nds.map((x) =>
              x.id === n.id
                ? { ...x, data: { ...(x.data as any), props: { ...((x.data as any).props ?? {}), [k]: v } } }
                : x
            )
          ),
      });
    },
    [onSelectionChange, pendingLink, setEdges, setNodes]
  );

  const onEdgeClick = useCallback(
    (_evt: any, edge: Edge) => {
      const e = edge as any;
      const linkType = e.data?.linkType as LinkTool;

      onSelectionChange?.({
        kind: "link",
        id: edge.id,
        linkType,
        description: e.data?.description ?? "",
        props: e.data?.props ?? {},
        setDescription: (v) =>
          setEdges((eds) =>
            eds.map((x) => (x.id === edge.id ? { ...x, data: { ...(x.data as any), description: v } } : x))
          ),
        setProp: (k, v) =>
          setEdges((eds) =>
            eds.map((x) =>
              x.id === edge.id
                ? { ...x, data: { ...(x.data as any), props: { ...((x.data as any).props ?? {}), [k]: v } } }
                : x
            )
          ),
      });
    },
    [onSelectionChange, setEdges]
  );

  const onPaneClick = useCallback(() => {
    setRelationMenuNodeId(null);
    setPendingLink(null);
    onSelectionChange?.(null);
  }, [onSelectionChange]);

  const nodesWithUi = useMemo(() => {
    return nodes.map((n) => {
      if (n.type !== "wam") return n;

      const isMenuOpen = relationMenuNodeId === n.id;

      return {
        ...n,
        className: pendingLink?.sourceId && n.id === pendingLink.sourceId ? "nodePendingSource" : n.className,
        data: {
          ...(n.data as any),
          showRelationMenu: isMenuOpen,
          onPickRelation: (linkType: LinkTool) => startRelationFromNode(n.id, linkType),
        },
      };
    });
  }, [nodes, pendingLink?.sourceId, relationMenuNodeId, startRelationFromNode]);

  return (
    <div ref={wrapperRef} className="rfWrapper">
      {pendingLink && <div className="pendingBadge">{pendingLink.linkType.toUpperCase()} selected — click 2 elements</div>}

      <ReactFlow
        nodes={nodesWithUi}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onNodeDragStop={onNodeDragStop}   // ✅ important for containment updates
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        onDrop={onDrop}
        onDragOver={onDragOver}
        nodesConnectable
        fitView
        fitViewOptions={{ padding: 0.2 }}
        panOnScroll
        zoomOnScroll
        zoomOnPinch
        selectionOnDrag
        snapToGrid
        snapGrid={[16, 16]}
        connectionLineType={ConnectionLineType.SmoothStep}
        connectionLineStyle={connectionLineStyle}
      >
        <Background gap={16} size={1} />
        <MiniMap pannable zoomable />
        <Controls position="bottom-right" />
      </ReactFlow>
    </div>
  );
}

export default function MainCanvas(props: MainCanvasProps) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}
