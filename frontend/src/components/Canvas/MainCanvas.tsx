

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
  type Connection,
  type Edge,
  type Node,
} from "reactflow";
import "reactflow/dist/style.css";

import WamNode, { type WamNodeData } from "../Palette/WamNode";
import "../Palette/WamNode.css";
import type { WamElementType } from "../Palette/WamPalette";

export type LinkTool = "legacy" | "invocation" | "trust";

type MainCanvasProps = {
  // If you don't pass this prop, it will behave as "legacy" by default
  activeLinkTool?: LinkTool;
};

const initialNodes: Node<WamNodeData>[] = [];
const initialEdges: Edge[] = [];

function CanvasInner({ activeLinkTool = "legacy" }: MainCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const { screenToFlowPosition } = useReactFlow();

  const [nodes, setNodes, onNodesChange] =
    useNodesState<WamNodeData>(initialNodes);
  const [edges, setEdges, onEdgesChange] =
    useEdgesState(initialEdges);

  const nodeTypes = useMemo(() => ({ wam: WamNode }), []);

  const onConnect = useCallback(
    (params: Connection) => {
      // Guard: React Flow can send incomplete params during some interactions
      if (!params.source || !params.target) return;

      const linkType: LinkTool = activeLinkTool;

      const isLegacy = linkType === "legacy";
      const isTrust = linkType === "trust";

      const newEdge: Edge = {
        id: `e_${crypto.randomUUID()}`,
        source: params.source,
        target: params.target,
        sourceHandle: params.sourceHandle ?? null,
        targetHandle: params.targetHandle ?? null,

        type: "straight",
        style: { strokeWidth: 2 },

        markerEnd: isLegacy ? undefined : { type: MarkerType.ArrowClosed },
        label: isTrust ? "Trust" : undefined,

        data: { linkType },
      };

      setEdges((eds) => addEdge(newEdge, eds));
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

      const wamType = event.dataTransfer.getData(
        "application/reactflow"
      ) as WamElementType | "";

      // Prevent dropping link tools as nodes
      if (!wamType || wamType === "legacy" || wamType === "invocation" || wamType === "trust") return;

      const label = event.dataTransfer.getData("wam/label") || wamType;

      const bounds = wrapperRef.current?.getBoundingClientRect();
      if (!bounds) return;

      const position = screenToFlowPosition({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });

      const newNode: Node<WamNodeData> = {
        id: `node_${crypto.randomUUID()}`,
        type: "wam",
        position,
        data: { label, wamType },
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [screenToFlowPosition, setNodes]
  );

  return (
    <div ref={wrapperRef} style={{ width: "100%", height: "100%" }}>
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
        snapToGrid
        snapGrid={[16, 16]}
      >
        <Background gap={16} />
        <MiniMap pannable zoomable />
        <Controls />
      </ReactFlow>
    </div>
  );
}

export default function MainCanvas({ activeLinkTool }: MainCanvasProps) {
  return (
    <ReactFlowProvider>
      <CanvasInner activeLinkTool={activeLinkTool} />
    </ReactFlowProvider>
  );
}