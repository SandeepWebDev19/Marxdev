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

type MainCanvasProps = {
  activeLinkTool?: LinkTool;
  onActivateLinkTool?: (tool: LinkTool) => void;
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
    label: "Trust",
  };
}

function CanvasInner({ activeLinkTool = "legacy" }: MainCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const { screenToFlowPosition, getNode } = useReactFlow();

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const nodeTypes = useMemo(
    () => ({ wam: WamNode, relationship: RelationshipNode }),
    []
  );

  // Make the preview (while dragging a connection) NOT gray
  const connectionLineStyle = useMemo(
    () => ({ strokeWidth: 2, stroke: "#111827" }),
    []
  );

  const onConnect = useCallback(
    (params: Connection) => {
      // React Flow allows nulls during intermediate states; Edge does not.
      if (!params.source || !params.target) return;

      // Determine linkType for the edge:
      // - if connecting from/to a relationship node: inherit its linkType
      // - otherwise: use currently activeLinkTool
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

      // Relationship tools are now DROPPED as real canvas elements
      if (wamType === "legacy" || wamType === "invocation" || wamType === "trust") {
        const newRelationshipNode: Node<RelationshipNodeData> = {
          id: `rel_${crypto.randomUUID()}`,
          type: "relationship",
          position,
          data: { linkType: wamType },
          connectable: true,
        };

        setNodes((nds) => nds.concat(newRelationshipNode));
        return;
      }

      // Standard node drop
      const label = event.dataTransfer.getData("wam/label") || wamType;

      const newNode: Node<WamNodeData> = {
        id: `node_${crypto.randomUUID()}`,
        type: "wam",
        position,
        data: { label, wamType },
        // Prevent starting connections from normal nodes (but they can receive)
        connectable: false,
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [screenToFlowPosition, setNodes]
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
