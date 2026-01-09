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

// ---- expected AI diagram shape (matches your ChatWidget usage) ----
export type AiDiagram = {
  nodes: Array<{
    id: string;
    type: string; // <-- CHANGED: AI may return unknown types (Realm/DataUnit/etc.)
    name?: string;
    label?: string;
    description?: string;
    props?: Record<string, any>;
    position?: { x: number; y: number };
  }>;
  edges: Array<{
    id?: string;
    type: LinkTool;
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

/** Default machine-readable descriptive language for nodes */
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

/** Default machine-readable descriptive language for edges */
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
  offset?: number,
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
    pathOptions: offset ? { offset } : undefined,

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

/**
 * If we don't set sourceHandle/targetHandle on AI edges,
 * ReactFlow chooses defaults and routing can look like the "rails" issue.
 */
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

/**
 * Normalize AI node types into your supported WamElementType values.
 * - Realm/Relam -> securityRealm
 * - DataUnit/Database/DB -> dataset
 * - Unknown -> application (fallback) but label will show the unknown type
 */
function normalizeAiType(rawType: unknown): { wamType: WamElementType; labelIfUnknown?: string } {
  const original = String(rawType ?? "").trim();
  const t = original.toLowerCase();

  // Security Realm (including typo)
  if (t === "realm" || t === "relam" || t === "securityrealm" || t.includes("security realm")) {
    return { wamType: "securityRealm" };
  }

  // DataUnit / Database synonyms
  if (t === "dataunit" || t === "data unit" || t.includes("data unit") || t === "database" || t === "db") {
    return { wamType: "dataset", labelIfUnknown: original };
  }

  // Other common synonyms
  if (t === "dataprovider" || t === "data provider") return { wamType: "dataProvider" };
  if (t === "identityprovider" || t === "identity provider" || t === "idp") return { wamType: "identityProvider" };

  // Exact supported names (case-insensitive)
  if (t === "service") return { wamType: "service" };
  if (t === "aiservice" || t === "ai service") return { wamType: "aiService" };
  if (t === "application") return { wamType: "application" };
  if (t === "aiapplication" || t === "ai application") return { wamType: "aiApplication" };
  if (t === "dataset") return { wamType: "dataset" };
  if (t === "processunit" || t === "process unit" || t === "processingunit" || t === "processing unit")
    return { wamType: "processUnit" };
  if (t === "aiprocess" || t === "ai process") return { wamType: "aiProcess" };

  // Fallback: still render a shape
  return { wamType: "application", labelIfUnknown: original || "Unknown" };
}

// ---- map AI diagram -> your existing WamNode-based ReactFlow model ----
function mapAiDiagramToCanvas(diagram: AiDiagram): { nodes: Node<WamNodeData>[]; edges: Edge[] } {
  const nodes: Node<WamNodeData>[] = diagram.nodes.map((n, idx) => {
    const norm = normalizeAiType(n.type);

    // If type is unknown, show the raw type as label (your requirement)
    const label = n.label ?? n.name ?? norm.labelIfUnknown ?? String(n.type ?? "");

    const position =
      n.position ??
      ({
        x: 80 + (idx % 4) * 220,
        y: 80 + Math.floor(idx / 4) * 160,
      } as const);

    return {
      id: n.id,
      type: "wam",
      position,
      data: {
        label,
        wamType: norm.wamType, // <-- CHANGED: always a supported type now
        rotation: 0,
        description: n.description ?? "",
        props: { ...defaultPropsFor(norm.wamType), ...(n.props ?? {}) }, // <-- CHANGED
      },
      // IMPORTANT: do NOT force tiny fixed bounds; it breaks routing geometry.
      connectable: true,
    };
  });

  const pos = new Map<string, { x: number; y: number }>();
  nodes.forEach((n) => pos.set(n.id, n.position));

  const edges: Edge[] = diagram.edges.map((e) => {
    const fromPos = pos.get(e.from) ?? { x: 0, y: 0 };
    const toPos = pos.get(e.to) ?? { x: 0, y: 0 };

    const { sourceHandle, targetHandle } = pickHandlesForEdge(fromPos, toPos);

    return {
      ...makeEdge(e.type, e.from, e.to, sourceHandle, targetHandle, undefined, e.id),
      data: {
        linkType: e.type,
        description: e.description ?? "",
        props: { ...defaultEdgePropsFor(e.type), ...(e.props ?? {}) },
      },
    };
  });

  return { nodes, edges };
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

      const position = screenToFlowPosition({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });

      const label = event.dataTransfer.getData("wam/label") || wamType;

      const newNode: Node<WamNodeData> = {
        id: `node_${crypto.randomUUID()}`,
        type: "wam",
        position,
        data: {
          label,
          wamType,
          rotation: 0,
          description: "",
          props: defaultPropsFor(wamType),
        },
        connectable: true,
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [onActivateLinkTool, screenToFlowPosition, setNodes, setEdges]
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
    (_evt: any, node: Node) => {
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

      setRelationMenuNodeId(node.id);

      if (node.type === "wam") {
        const data = node.data as WamNodeData;
        const label = data.label ?? "";
        const rotation = data.rotation ?? 0;
        const description = data.description ?? "";
        const props = (data.props ?? {}) as Record<string, any>;

        onSelectionChange?.({
          kind: "wam",
          id: node.id,
          wamType: data.wamType,
          label,
          rotation,
          description,
          props,

          setLabel: (v) =>
            setNodes((nds) => nds.map((x) => (x.id === node.id ? { ...x, data: { ...x.data, label: v } } : x))),

          setRotation: (deg) =>
            setNodes((nds) => nds.map((x) => (x.id === node.id ? { ...x, data: { ...x.data, rotation: deg } } : x))),

          setDescription: (v) =>
            setNodes((nds) =>
              nds.map((x) => (x.id === node.id ? { ...x, data: { ...x.data, description: v } } : x))
            ),

          setProp: (k, v) =>
            setNodes((nds) =>
              nds.map((x) =>
                x.id === node.id
                  ? {
                      ...x,
                      data: {
                        ...x.data,
                        props: { ...((x.data as any).props ?? {}), [k]: v },
                      },
                    }
                  : x
              )
            ),
        });
      } else {
        onSelectionChange?.(null);
      }
    },
    [pendingLink, onSelectionChange, setEdges, setNodes]
  );

  const onEdgeClick = useCallback(
    (_evt: any, edge: Edge) => {
      const linkType = (edge.data as any)?.linkType as LinkTool | undefined;
      if (!linkType) return;

      const description = ((edge.data as any)?.description ?? "") as string;
      const props = (((edge.data as any)?.props ?? {}) as Record<string, any>);

      setRelationMenuNodeId(null);

      onSelectionChange?.({
        kind: "link",
        id: edge.id,
        linkType,
        description,
        props,

        setDescription: (v) =>
          setEdges((eds) => eds.map((e) => (e.id === edge.id ? { ...e, data: { ...(e.data as any), description: v } } : e))),

        setProp: (k, v) =>
          setEdges((eds) =>
            eds.map((e) =>
              e.id === edge.id
                ? {
                    ...e,
                    data: {
                      ...(e.data as any),
                      props: { ...(((e.data as any)?.props ?? {}) as any), [k]: v },
                    },
                  }
                : e
            )
          ),
      });
    },
    [onSelectionChange, setEdges]
  );

  const onPaneClick = useCallback(() => {
    if (pendingLink) setPendingLink(null);
    setRelationMenuNodeId(null);
    onSelectionChange?.(null);
  }, [pendingLink, onSelectionChange]);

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

//       // descriptive language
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

//       // descriptive language for links
//       description: string;
//       props: Record<string, any>;

//       setDescription: (v: string) => void;
//       setProp: (k: string, v: any) => void;
//     };

// type MainCanvasProps = {
//   activeLinkTool?: LinkTool;
//   onActivateLinkTool?: (tool: LinkTool) => void;
//   onSelectionChange?: (sel: SelectedItem) => void;
//   onModelChange?: (model: { nodes: Node[]; edges: Edge[] }) => void;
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
//   offset?: number
// ): Edge {
//   const isTrust = linkType === "trust";
//   const isInvocation = linkType === "invocation";

//   return {
//     id: `e_${crypto.randomUUID()}`,
//     source,
//     target,
//     sourceHandle: sourceHandle ?? undefined,
//     targetHandle: targetHandle ?? undefined,
//     type: "smoothstep",
//     pathOptions: offset ? { offset } : undefined,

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

//     // Descriptive language storage for links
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

// function CanvasInner({
//   activeLinkTool = "legacy",
//   onActivateLinkTool,
//   onSelectionChange,
//   onModelChange
// }: MainCanvasProps) {
//   const wrapperRef = useRef<HTMLDivElement | null>(null);
//   const { screenToFlowPosition } = useReactFlow();

//   const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
//   const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

//   useEffect(() => {
//     onModelChange?.({ nodes, edges });
//   }, [nodes, edges, onModelChange]);

//   const nodeTypes = useMemo(() => ({ wam: WamNode }), []);

//   const [pendingLink, setPendingLink] = useState<{
//     linkType: LinkTool;
//     sourceId: string | null;
//   } | null>(null);

//   const [relationMenuNodeId, setRelationMenuNodeId] = useState<string | null>(
//     null
//   );

//   const connectionLineStyle = useMemo(
//     () => ({ strokeWidth: 2, stroke: "#111827" }),
//     []
//   );

//   const onConnect = useCallback(
//     (params: Connection) => {
//       if (!params.source || !params.target) return;

//       setEdges((eds) => {
//         const parallelCount = eds.filter(
//           (e) =>
//             (e.source === params.source && e.target === params.target) ||
//             (e.source === params.target && e.target === params.source)
//         ).length;

//         const offset = parallelCount ? 20 * parallelCount : 0;

//         return addEdge(
//           makeEdge(
//             activeLinkTool,
//             params.source!,
//             params.target!,
//             params.sourceHandle,
//             params.targetHandle,
//             offset
//           ),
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

//       const wamType = (event.dataTransfer.getData(
//         "application/reactflow"
//       ) as WamElementType | "")!;
//       if (!wamType) return;

//       const bounds = wrapperRef.current?.getBoundingClientRect();
//       if (!bounds) return;

//       // Link tools are palette items too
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

//       // Store descriptive language in node.data
//       const newNode: Node<WamNodeData> = {
//         id: `node_${crypto.randomUUID()}`,
//         type: "wam",
//         position,
//         data: {
//           label,
//           wamType,
//           rotation: 0,

//           // descriptive language (human + machine)
//           description: "",
//           props: defaultPropsFor(wamType),
//         },

//         style: { width: 90, height: 56 },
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
//           setEdges((eds) =>
//             addEdge(
//               makeEdge(pendingLink.linkType, pendingLink.sourceId!, node.id),
//               eds
//             )
//           );
//         }

//         setPendingLink(null);
//         return;
//       }

//       setRelationMenuNodeId(node.id);

//     if (node.type === "wam") {
//       const data = node.data as WamNodeData;
//       const label = data.label ?? "";
//       const rotation = data.rotation ?? 0;
//       const description = data.description ?? "";
//       const props = (data.props ?? {}) as Record<string, any>;

//       onSelectionChange?.({
//         kind: "wam",
//         id: node.id,
//         wamType: data.wamType,
//         label,
//         rotation,
//         description,
//         props,

//         setLabel: (v) =>
//           setNodes((nds) =>
//             nds.map((x) =>
//               x.id === node.id ? { ...x, data: { ...x.data, label: v } } : x
//             )
//           ),

//         setRotation: (deg) =>
//           setNodes((nds) =>
//             nds.map((x) =>
//               x.id === node.id ? { ...x, data: { ...x.data, rotation: deg } } : x
//             )
//           ),

//         setDescription: (v) =>
//           setNodes((nds) =>
//             nds.map((x) =>
//               x.id === node.id
//                 ? { ...x, data: { ...x.data, description: v } }
//                 : x
//             )
//           ),

//         setProp: (k, v) =>
//           setNodes((nds) =>
//             nds.map((x) =>
//               x.id === node.id
//                 ? {
//                     ...x,
//                     data: {
//                       ...x.data,
//                       props: { ...((x.data as any).props ?? {}), [k]: v },
//                     },
//                   }
//                 : x
//             )
//           ),
//       });
//     } else {
//       onSelectionChange?.(null);
//     }
//     },
//     [pendingLink, onSelectionChange, setEdges, setNodes]
//   );

//     const onEdgeClick = useCallback(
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
//           setEdges((eds) =>
//             eds.map((e) =>
//               e.id === edge.id
//                 ? { ...e, data: { ...(e.data as any), description: v } }
//                 : e
//             )
//           ),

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
//         className:
//           pendingLink?.sourceId && n.id === pendingLink.sourceId
//             ? "nodePendingSource"
//             : n.className,
//         data: {
//           ...(n.data as any),
//           showRelationMenu: isMenuOpen,
//           onPickRelation: (linkType: LinkTool) =>
//             startRelationFromNode(n.id, linkType),
//         },
//       };
//     });
//   }, [nodes, pendingLink?.sourceId, relationMenuNodeId, startRelationFromNode]);

//   return (
//     <div ref={wrapperRef} className="rfWrapper">
//       {pendingLink && (
//         <div className="pendingBadge">
//           {pendingLink.linkType.toUpperCase()} selected — click 2 elements
//         </div>
//       )}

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
