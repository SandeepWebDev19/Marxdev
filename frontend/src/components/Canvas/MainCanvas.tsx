// import React, { useCallback, useMemo, useRef, useState } from "react";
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
//       setLabel: (v: string) => void;
//       setRotation: (deg: number) => void;
//     }
//   | {
//       kind: "link";
//       id: string;
//       linkType: LinkTool;
//     };

// type MainCanvasProps = {
//   activeLinkTool?: LinkTool;
//   onActivateLinkTool?: (tool: LinkTool) => void;
//   onSelectionChange?: (sel: SelectedItem) => void;
// };

// const initialNodes: Node[] = [];
// const initialEdges: Edge[] = [];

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

//     markerEnd:
//       isTrust || isInvocation
//         ? { type: MarkerType.ArrowClosed, color: "#111827" }
//         : undefined,

//     label: isTrust ? "Trust" : undefined,
//     labelBgPadding: [6, 3],
//     labelBgBorderRadius: 6,
//     labelBgStyle: { fill: "rgba(255,255,255,0.9)" },
//     labelStyle: { fill: "#111827", fontSize: 8, fontWeight: 200 },

//     style: { strokeWidth: 2, stroke: "#111827" },
//     data: { linkType },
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
// }: MainCanvasProps) {
//   const wrapperRef = useRef<HTMLDivElement | null>(null);
//   const { screenToFlowPosition } = useReactFlow();

//   const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
//   const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

//   const nodeTypes = useMemo(() => ({ wam: WamNode }), []);

//   const [pendingLink, setPendingLink] = useState<{
//     linkType: LinkTool;
//     sourceId: string | null;
//   } | null>(null);

//   // which node currently shows the 3-arrow relation menu
//   const [relationMenuNodeId, setRelationMenuNodeId] = useState<string | null>(
//     null
//   );

//   const connectionLineStyle = useMemo(
//     () => ({ strokeWidth: 2, stroke: "#111827" }),
//     []
//   );

//   // Normal handle-to-handle drag connection (unchanged)
//   const onConnect = useCallback(
//     (params: Connection) => {
//       if (!params.source || !params.target) return;

//       setEdges((eds) => {
//         // count parallel edges to create an offset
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

//       // Relationship drop: keep your existing behavior
//       if (
//         wamType === "legacy" ||
//         wamType === "invocation" ||
//         wamType === "trust"
//       ) {
//         onActivateLinkTool?.(wamType);

//         const hitId = getNodeIdUnderPointer(event.clientX, event.clientY);

//         setPendingLink({
//           linkType: wamType,
//           sourceId: hitId, // null if dropped on empty canvas
//         });

//         // close menu when entering pending mode
//         setRelationMenuNodeId(null);
//         return;
//       }

//       // Standard node drop
//       const position = screenToFlowPosition({
//         x: event.clientX - bounds.left,
//         y: event.clientY - bounds.top,
//       });

//       const label = event.dataTransfer.getData("wam/label") || wamType;

//       const newNode: Node<WamNodeData & { rotation: number }> = {
//         id: `node_${crypto.randomUUID()}`,
//         type: "wam",
//         position,
//         data: { label, wamType, rotation: 0},
//         connectable: true,
//       };

//       setNodes((nds) => nds.concat(newNode));
//     },
//     [onActivateLinkTool, screenToFlowPosition, setNodes]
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
//       // If we are in pending relationship mode: click 2 nodes to create edge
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

//       // Normal click: show relation arrows menu for this node
//       setRelationMenuNodeId(node.id);

//       // Normal selection -> right panel (unchanged)
//       if (node.type === "wam") {
//         const data = node.data as WamNodeData & { rotation?: number };
//         const label = data.label ?? "";
//         const rotation = data.rotation ?? 0;

//         onSelectionChange?.({
//           kind: "wam",
//           id: node.id,
//           wamType: data.wamType,
//           label,
//           rotation,
//           setLabel: (v) =>
//             setNodes((nds) =>
//               nds.map((x) =>
//                 x.id === node.id
//                   ? { ...x, data: { ...x.data, label: v } }
//                   : x
//               )
//             ),
//           setRotation: (deg) =>
//             setNodes((nds) =>
//               nds.map((x) =>
//                 x.id === node.id
//                   ? { ...x, data: { ...x.data, rotation: deg } }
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

//       // close node menu when selecting an edge
//       setRelationMenuNodeId(null);

//       onSelectionChange?.({
//         kind: "link",
//         id: edge.id,
//         linkType,
//       });
//     },
//     [onSelectionChange]
//   );

//   const onPaneClick = useCallback(() => {
//     if (pendingLink) setPendingLink(null);
//     setRelationMenuNodeId(null);
//     onSelectionChange?.(null);
//   }, [pendingLink, onSelectionChange]);

//   // inject relation menu UI props into node data (so WamNode can render it)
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

import React, { useCallback, useMemo, useRef, useState } from "react";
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
      setLabel: (v: string) => void;
      setRotation: (deg: number) => void;
    }
  | {
      kind: "link";
      id: string;
      linkType: LinkTool;
    };

type MainCanvasProps = {
  activeLinkTool?: LinkTool;
  onActivateLinkTool?: (tool: LinkTool) => void;
  onSelectionChange?: (sel: SelectedItem) => void;
};

const initialNodes: Node[] = [];
const initialEdges: Edge[] = [];

function makeEdge(
  linkType: LinkTool,
  source: string,
  target: string,
  sourceHandle?: string | null,
  targetHandle?: string | null,
  offset?: number
): Edge {
  const isTrust = linkType === "trust";
  const isInvocation = linkType === "invocation";

  return {
    id: `e_${crypto.randomUUID()}`,
    source,
    target,
    sourceHandle: sourceHandle ?? undefined,
    targetHandle: targetHandle ?? undefined,
    type: "smoothstep",
    pathOptions: offset ? { offset } : undefined,

    markerEnd:
      isTrust || isInvocation
        ? { type: MarkerType.ArrowClosed, color: "#111827" }
        : undefined,

    label: isTrust ? "Trust" : undefined,
    labelBgPadding: [6, 3],
    labelBgBorderRadius: 6,
    labelBgStyle: { fill: "rgba(255,255,255,0.9)" },
    labelStyle: { fill: "#111827", fontSize: 8, fontWeight: 200 },

    style: { strokeWidth: 2, stroke: "#111827" },
    data: { linkType },
    className: `edge-${linkType}`,
  };
}

function getNodeIdUnderPointer(clientX: number, clientY: number): string | null {
  const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
  if (!el) return null;

  const nodeEl = el.closest?.(".react-flow__node") as HTMLElement | null;
  return nodeEl?.dataset?.id ?? null;
}

function CanvasInner({
  activeLinkTool = "legacy",
  onActivateLinkTool,
  onSelectionChange,
}: MainCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const { screenToFlowPosition } = useReactFlow();

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const nodeTypes = useMemo(() => ({ wam: WamNode }), []);

  const [pendingLink, setPendingLink] = useState<{
    linkType: LinkTool;
    sourceId: string | null;
  } | null>(null);

  const [relationMenuNodeId, setRelationMenuNodeId] = useState<string | null>(
    null
  );

  const connectionLineStyle = useMemo(
    () => ({ strokeWidth: 2, stroke: "#111827" }),
    []
  );

  const onConnect = useCallback(
    (params: Connection) => {
      if (!params.source || !params.target) return;

      setEdges((eds) => {
        const parallelCount = eds.filter(
          (e) =>
            (e.source === params.source && e.target === params.target) ||
            (e.source === params.target && e.target === params.source)
        ).length;

        const offset = parallelCount ? 20 * parallelCount : 0;

        return addEdge(
          makeEdge(
            activeLinkTool,
            params.source!,
            params.target!,
            params.sourceHandle,
            params.targetHandle,
            offset
          ),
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

      const wamType = (event.dataTransfer.getData(
        "application/reactflow"
      ) as WamElementType | "")!;
      if (!wamType) return;

      const bounds = wrapperRef.current?.getBoundingClientRect();
      if (!bounds) return;

      if (
        wamType === "legacy" ||
        wamType === "invocation" ||
        wamType === "trust"
      ) {
        onActivateLinkTool?.(wamType);

        const hitId = getNodeIdUnderPointer(event.clientX, event.clientY);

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

      const newNode: Node<WamNodeData & { rotation: number }> = {
        id: `node_${crypto.randomUUID()}`,
        type: "wam",
        position,
        data: { label, wamType, rotation: 0 },

        // IMPORTANT: initial size for NodeResizer
        style: { width: 90, height: 56 },

        connectable: true,
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [onActivateLinkTool, screenToFlowPosition, setNodes]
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
          setEdges((eds) =>
            addEdge(
              makeEdge(pendingLink.linkType, pendingLink.sourceId!, node.id),
              eds
            )
          );
        }

        setPendingLink(null);
        return;
      }

      setRelationMenuNodeId(node.id);

      if (node.type === "wam") {
        const data = node.data as WamNodeData & { rotation?: number };
        const label = data.label ?? "";
        const rotation = data.rotation ?? 0;

        onSelectionChange?.({
          kind: "wam",
          id: node.id,
          wamType: data.wamType,
          label,
          rotation,
          setLabel: (v) =>
            setNodes((nds) =>
              nds.map((x) =>
                x.id === node.id ? { ...x, data: { ...x.data, label: v } } : x
              )
            ),
          setRotation: (deg) =>
            setNodes((nds) =>
              nds.map((x) =>
                x.id === node.id
                  ? { ...x, data: { ...x.data, rotation: deg } }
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

      setRelationMenuNodeId(null);

      onSelectionChange?.({
        kind: "link",
        id: edge.id,
        linkType,
      });
    },
    [onSelectionChange]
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
        className:
          pendingLink?.sourceId && n.id === pendingLink.sourceId
            ? "nodePendingSource"
            : n.className,
        data: {
          ...(n.data as any),
          showRelationMenu: isMenuOpen,
          onPickRelation: (linkType: LinkTool) =>
            startRelationFromNode(n.id, linkType),
        },
      };
    });
  }, [nodes, pendingLink?.sourceId, relationMenuNodeId, startRelationFromNode]);

  return (
    <div ref={wrapperRef} className="rfWrapper">
      {pendingLink && (
        <div className="pendingBadge">
          {pendingLink.linkType.toUpperCase()} selected — click 2 elements
        </div>
      )}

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
