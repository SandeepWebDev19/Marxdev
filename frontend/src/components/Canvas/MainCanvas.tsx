import { useCallback, useMemo } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from "reactflow";
import "reactflow/dist/style.css";

type WamNodeData = {
  label: string;
};

const initialNodes: Node<WamNodeData>[] = [
  {
    id: "n1",
    type: "default",
    position: { x: 200, y: 120 },
    data: { label: "Start (WAM Element)" },
  },
];

const initialEdges: Edge[] = [];

export default function MainCanvas() {
  const [nodes, setNodes, onNodesChange] =
    useNodesState<WamNodeData>(initialNodes);
  const [edges, setEdges, onEdgesChange] =
    useEdgesState(initialEdges);

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) =>
        addEdge({ ...params, animated: true }, eds)
      );
    },
    [setEdges]
  );

  const fitViewOptions = useMemo(
    () => ({ padding: 0.2 }),
    []
  );

  return (
    <div style={{ width: "100%", height: "100vh" }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        fitView
        fitViewOptions={fitViewOptions}
        snapToGrid
        snapGrid={[16, 16]}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
      >
        <Background gap={16} />
        <MiniMap pannable zoomable />
        <Controls />
      </ReactFlow>
    </div>
  );
}
