import { Handle, Position, type NodeProps } from "reactflow";
import type { LinkTool } from "../Canvas/MainCanvas";

export type RelationshipNodeData = {
  linkType: LinkTool;
};

export default function RelationshipNode({
  data,
}: NodeProps<RelationshipNodeData>) {
  const isArrow = data.linkType !== "legacy";

  return (
    <div className={`relationshipNode ${data.linkType}`}>
      {/* LEFT END */}
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="relationshipHandle"
      />

      {/* LINE */}
      <div className="relationshipLine">
        {isArrow && <div className="relationshipArrow" />}
      </div>

      {/* RIGHT END */}
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="relationshipHandle"
      />
    </div>
  );
}
