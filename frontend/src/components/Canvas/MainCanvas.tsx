import React, { useCallback, useMemo, useRef } from "react";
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
import RelationshipNode, { type RelationshipNodeData } from "../Palette/RelationshipNode";
import "../Palette/WamNode.css";
import "../Palette/RelationshipNode.css";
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
      kind: "relationship";
      id: string;
      linkType: LinkTool;
      label: string;
      rotation: number;
      setLabel: (v: string) => void;
      setRotation: (deg: number) => void;
    };

type MainCanvasProps = {
  activeLinkTool?: LinkTool; // kept for fallback styling only
  onActivateLinkTool?: (tool: LinkTool) => void; // optional
  onSelectionChange?: (sel: SelectedItem) => void;
};

const initialNodes: Node[] = [];
const initialEdges: Edge[] = [];

function edgeVisual(linkType: LinkTool) {
  const base = {
    type: "smoothstep" as const,
    style: { strokeWidth: 2 },
    className: `edge-${linkType}`,
  };

  if (linkType === "legacy") {
    return { ...base, markerEnd: undefined, label: undefined };
  }

  if (linkType === "invocation") {
    return {
      ...base,
      markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18 },
      label: undefined,
    };
  }

  // trust
  return {
    ...base,
    markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18 },
    label: undefined, // label text is on the relationship node itself (default "Trust")
  };
}

function CanvasInner({ activeLinkTool = "legacy", onSelectionChange }: MainCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const { screenToFlowPosition, getNode } = useReactFlow();

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const nodeTypes = useMemo(
    () => ({ wam: WamNode, relationship: RelationshipNode }),
    []
  );

  // Preview connection line style (not gray)
  const connectionLineStyle = useMemo(
    () => ({ strokeWidth: 2, stroke: "#111827" }),
    []
  );

  const onConnect = useCallback(
    (params: Connection) => {
      if (!params.source || !params.target) return;

      // Determine relationship type for edge:
      // Prefer relationship node type if either end is a relationship node.
      let linkType: LinkTool = activeLinkTool;

      const s = getNode(params.source);
      if (s?.type === "relationship") {
        linkType = (s.data as RelationshipNodeData).linkType;
      }

      const t = getNode(params.target);
      if (t?.type === "relationship") {
        linkType = (t.data as RelationshipNodeData).linkType;
      }

      const visual = edgeVisual(linkType);

      const newEdge: Edge = {
        id: `e_${crypto.randomUUID()}`,
        source: params.source,
        target: params.target,
        sourceHandle: params.sourceHandle ?? null,
        targetHandle: params.targetHandle ?? null,
        ...visual,
        data: { linkType },
      };

      setEdges((eds) => addEdge(newEdge, eds));
    },
    [activeLinkTool, getNode, setEdges]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const wamType = event.dataTransfer.getData("application/reactflow") as
        | WamElementType
        | "";

      if (!wamType) return;

      const bounds = wrapperRef.current?.getBoundingClientRect();
      if (!bounds) return;

      const position = screenToFlowPosition({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });

      // Relationship nodes
      if (wamType === "legacy" || wamType === "invocation" || wamType === "trust") {
        const newRelationshipNode: Node<RelationshipNodeData> = {
          id: `rel_${crypto.randomUUID()}`,
          type: "relationship",
          position,
          data: {
            linkType: wamType,
            label: wamType === "trust" ? "Trust" : "", // IMPORTANT: default Trust label
            rotation: 0,
          },
          connectable: true,
        };

        setNodes((nds) => nds.concat(newRelationshipNode));
        return;
      }

      // Standard WAM node drop
      const label = event.dataTransfer.getData("wam/label") || wamType;

      const newNode: Node<WamNodeData & { rotation?: number }> = {
        id: `node_${crypto.randomUUID()}`,
        type: "wam",
        position,
        data: { label, wamType, rotation: 0 },
        connectable: true, // allow being a target; source handles are disabled in WamNode.tsx
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [screenToFlowPosition, setNodes]
  );

  const handleSelectionChange = useCallback(
  ({ nodes: selectedNodes }: { nodes: Node[] }) => {
    const n = selectedNodes?.[0];

    if (!n) {
      onSelectionChange?.(null);
      return;
    }

    // Relationship node selected
    if (n.type === "relationship") {
      const data = n.data as RelationshipNodeData;
      const label = data.label ?? (data.linkType === "trust" ? "Trust" : "");
      const rotation = data.rotation ?? 0;

      onSelectionChange?.({
        kind: "relationship",
        id: n.id,
        linkType: data.linkType,
        label,
        rotation,
        setLabel: (v) =>
          setNodes((nds) =>
            nds.map((x) =>
              x.id === n.id ? { ...x, data: { ...(x.data as any), label: v } } : x
            )
          ),
        setRotation: (deg) =>
          setNodes((nds) =>
            nds.map((x) =>
              x.id === n.id ? { ...x, data: { ...(x.data as any), rotation: deg } } : x
            )
          ),
      });

      return;
    }

    // WAM node selected
    if (n.type === "wam") {
      const data = n.data as WamNodeData & { rotation?: number };
      const label = data.label ?? "";
      const rotation = data.rotation ?? 0;

      onSelectionChange?.({
        kind: "wam",
        id: n.id,
        wamType: data.wamType,
        label,
        rotation,
        setLabel: (v) =>
          setNodes((nds) =>
            nds.map((x) =>
              x.id === n.id ? { ...x, data: { ...(x.data as any), label: v } } : x
            )
          ),
        setRotation: (deg) =>
          setNodes((nds) =>
            nds.map((x) =>
              x.id === n.id ? { ...x, data: { ...(x.data as any), rotation: deg } } : x
            )
          ),
      });

      return;
    }

    onSelectionChange?.(null);
  },
  [onSelectionChange, setNodes]
);

  return (
    <div ref={wrapperRef} className="rfWrapper">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onSelectionChange={handleSelectionChange}
        onDrop={onDrop}
        onDragOver={onDragOver}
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
        nodesConnectable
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
