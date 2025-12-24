// import React, { useCallback, useMemo, useRef } from "react";
// import ReactFlow, {
//   Background,
//   Controls,
//   MiniMap,
//   addEdge,
//   useEdgesState,
//   useNodesState,
//   ReactFlowProvider,
//   useReactFlow,
//   type Connection,
//   type Edge,
//   type Node,
// } from "reactflow";
// import "reactflow/dist/style.css";
// import type { WamElementType } from "../Palette/WamPalette";

// type WamNodeData = {
//   label: string;
//   wamType: WamElementType;
// };

// const initialNodes: Node<WamNodeData>[] = [];
// const initialEdges: Edge[] = [];

// function CanvasInner() {
//   const wrapperRef = useRef<HTMLDivElement | null>(null);
//   const { screenToFlowPosition } = useReactFlow();

//   const [nodes, setNodes, onNodesChange] = useNodesState<WamNodeData>(initialNodes);
//   const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

//   const onConnect = useCallback(
//     (params: Connection) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
//     [setEdges]
//   );

//   const fitViewOptions = useMemo(() => ({ padding: 0.2 }), []);

//   const onDragOver = useCallback((event: React.DragEvent) => {
//     event.preventDefault();
//     event.dataTransfer.dropEffect = "move";
//   }, []);

//   const onDrop = useCallback(
//     (event: React.DragEvent) => {
//       event.preventDefault();

//       const type = event.dataTransfer.getData("application/reactflow") as WamElementType | "";
//       if (!type) return;

//       const label = event.dataTransfer.getData("wam/label") || type;

//       const bounds = wrapperRef.current?.getBoundingClientRect();
//       if (!bounds) return;

//       // Convert mouse position to flow coordinates
//       const position = screenToFlowPosition({
//         x: event.clientX - bounds.left,
//         y: event.clientY - bounds.top,
//       });

//       const newNode: Node<WamNodeData> = {
//         id: `node_${crypto.randomUUID()}`,
//         type: "default",
//         position,
//         data: { label, wamType: type },
//       };

//       setNodes((nds) => nds.concat(newNode));
//     },
//     [screenToFlowPosition, setNodes]
//   );

//   return (
//     <div ref={wrapperRef} style={{ width: "100%", height: "100%" }}>
//       <ReactFlow
//         nodes={nodes}
//         edges={edges}
//         onNodesChange={onNodesChange}
//         onEdgesChange={onEdgesChange}
//         onConnect={onConnect}
//         onDrop={onDrop}
//         onDragOver={onDragOver}
//         fitView
//         fitViewOptions={fitViewOptions}
//         snapToGrid
//         snapGrid={[16, 16]}
//         defaultViewport={{ x: 0, y: 0, zoom: 1 }}
//       >
//         <Background gap={16} />
//         <MiniMap pannable zoomable />
//         <Controls />
//       </ReactFlow>
//     </div>
//   );
// }

// export default function MainCanvas() {
//   // Provider is required for useReactFlow() in CanvasInner
//   return (
//     <ReactFlowProvider>
//       <CanvasInner />
//     </ReactFlowProvider>
//   );
// }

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

const initialNodes: Node<WamNodeData>[] = [];
const initialEdges: Edge[] = [];

function CanvasInner() {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const { screenToFlowPosition } = useReactFlow();

  const [nodes, setNodes, onNodesChange] = useNodesState<WamNodeData>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const nodeTypes = useMemo(() => ({ wam: WamNode }), []);

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            type: "straight",
            markerEnd: { type: MarkerType.ArrowClosed },
          },
          eds
        )
      );
    },
    [setEdges]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const wamType = event.dataTransfer.getData("application/reactflow") as WamElementType | "";
      if (!wamType) return;

      const label = event.dataTransfer.getData("wam/label") || wamType;

      const bounds = wrapperRef.current?.getBoundingClientRect();
      if (!bounds) return;

      const position = screenToFlowPosition({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      });

      const newNode: Node<WamNodeData> = {
        id: `node_${crypto.randomUUID()}`,
        type: "wam", // IMPORTANT: use custom node type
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

export default function MainCanvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}
