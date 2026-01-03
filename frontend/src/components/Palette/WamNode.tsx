// import { Handle, Position, type NodeProps } from "reactflow";
// import type { WamElementType } from "./WamPalette";

// export type WamNodeData = {
//   label: string;
//   wamType: WamElementType;
//   rotation?: number;
// };

// const svgCommon = {
//   fill: "none",
//   stroke: "#111827",
//   strokeWidth: 1.5,
//   strokeLinecap: "round" as const,
//   strokeLinejoin: "round" as const,
// };

// function Shape({ type }: { type: WamElementType }) {
//   switch (type) {
//     case "service":
//       return (
//         <svg viewBox="0 0 64 40" width="90" height="56">
//           <path
//             d="M 32 7 Q 34 7 36 10 L 52 32 Q 54 35 50 35 L 14 35 Q 10 35 12 32 L 28 10 Q 30 7 32 7 Z"
//             {...svgCommon}
//           />
//         </svg>
//       );
//     case "aiService":
//       return (
//         <svg viewBox="0 0 64 40" width="90" height="56">
//           <path
//             d="M 32 7 Q 34 7 36 10 L 52 32 Q 54 35 50 35 L 14 35 Q 10 35 12 32 L 28 10 Q 30 7 32 7 Z"
//             {...svgCommon}
//           />
//           <circle cx="32" cy="24" r="3.5" fill="#111827" />
//         </svg>
//       );
//     case "application":
//     case "aiApplication":
//       return (
//         <svg viewBox="0 0 64 40" width="90" height="56">
//           <rect x="10" y="6" width="44" height="28" rx="8" {...svgCommon} />
//           {type === "aiApplication" ? <circle cx="32" cy="20" r="3.5" fill="#111827" /> : null}
//         </svg>
//       );
//     case "identityProvider":
//       return (
//         <svg viewBox="0 0 64 40" width="90" height="56">
//           <path
//             d="M 16 30 Q 16 26 20 24 L 42 10 Q 46 8 48 12 L 48 30 Q 48 34 44 34 L 20 34 Q 16 34 16 30 Z"
//             {...svgCommon}
//           />
//         </svg>
//       );
//     case "dataProvider":
//     case "dataset":
//       return (
//         <svg viewBox="0 0 64 40" width="90" height="56">
//           <ellipse cx="32" cy="10" rx="16" ry="6" {...svgCommon} />
//           <path d="M16 10 v16 c0 4 7 8 16 8 s16-4 16-8 V10" {...svgCommon} />
//           {type === "dataset" ? <circle cx="32" cy="22" r="3.5" fill="#111827" /> : null}
//         </svg>
//       );
//     case "processUnit":
//     case "aiProcess":
//       return (
//         <svg viewBox="0 0 64 40" width="90" height="56">
//           <circle cx="32" cy="20" r="14" {...svgCommon} />
//           {type === "aiProcess" ? <circle cx="32" cy="20" r="3.5" fill="#111827" /> : null}
//         </svg>
//       );
//     case "securityRealm":
//       return (
//         <svg viewBox="0 0 64 40" width="90" height="56">
//           <rect x="10" y="6" width="44" height="28" rx="6" {...svgCommon} />
//           <path d="M44 6 L54 16" {...svgCommon} />
//         </svg>
//       );
//     default:
//       return null;
//   }
// }

// export default function WamNode({ data }: NodeProps<WamNodeData>) {
//   const rotation = data.rotation ?? 0;

//   return (
//     <div className="wamNode" style={{ transform: `rotate(${rotation}deg)` }}>
//       {/* Handles must be inside the positioned box */}
//       <div className="wamShapeBox">
//         {/* 4 side SOURCE handles */}
//         <Handle className="wamHiddenHandle" type="source" position={Position.Top} id="sTop" isConnectable />
//         <Handle className="wamHiddenHandle" type="source" position={Position.Right} id="sRight" isConnectable />
//         <Handle className="wamHiddenHandle" type="source" position={Position.Bottom} id="sBottom" isConnectable />
//         <Handle className="wamHiddenHandle" type="source" position={Position.Left} id="sLeft" isConnectable />

//         {/* 4 corner SOURCE handles */}
//         <Handle className="wamHiddenHandle wamCornerHandle tl" type="source" position={Position.Top} id="sTL" isConnectable />
//         <Handle className="wamHiddenHandle wamCornerHandle tr" type="source" position={Position.Top} id="sTR" isConnectable />
//         <Handle className="wamHiddenHandle wamCornerHandle br" type="source" position={Position.Bottom} id="sBR" isConnectable />
//         <Handle className="wamHiddenHandle wamCornerHandle bl" type="source" position={Position.Bottom} id="sBL" isConnectable />

//         {/* 4 side TARGET handles */}
//         <Handle className="wamHiddenHandle" type="target" position={Position.Top} id="tTop" isConnectable />
//         <Handle className="wamHiddenHandle" type="target" position={Position.Right} id="tRight" isConnectable />
//         <Handle className="wamHiddenHandle" type="target" position={Position.Bottom} id="tBottom" isConnectable />
//         <Handle className="wamHiddenHandle" type="target" position={Position.Left} id="tLeft" isConnectable />

//         {/* 4 corner TARGET handles */}
//         <Handle className="wamHiddenHandle wamCornerHandle tl" type="target" position={Position.Top} id="tTL" isConnectable />
//         <Handle className="wamHiddenHandle wamCornerHandle tr" type="target" position={Position.Top} id="tTR" isConnectable />
//         <Handle className="wamHiddenHandle wamCornerHandle br" type="target" position={Position.Bottom} id="tBR" isConnectable />
//         <Handle className="wamHiddenHandle wamCornerHandle bl" type="target" position={Position.Bottom} id="tBL" isConnectable />

//         <div className="wamShape">
//           <Shape type={data.wamType} />
//         </div>
//       </div>

//       <div className="wamLabel">{data.label}</div>
//     </div>
//   );
// }

import { Handle, Position, type NodeProps } from "reactflow";
import type { WamElementType } from "./WamPalette";

export type WamNodeData = {
  label: string;
  wamType: WamElementType;
  rotation?: number;

  // injected UI props from canvas
  showRelationMenu?: boolean;
  onPickRelation?: (t: "legacy" | "invocation" | "trust") => void;
};

const svgCommon = {
  fill: "none",
  stroke: "#111827",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function Shape({ type }: { type: WamElementType }) {
  switch (type) {
    case "service":
      return (
        <svg viewBox="0 0 64 40" width="90" height="56">
          <path
            d="M 32 7 Q 34 7 36 10 L 52 32 Q 54 35 50 35 L 14 35 Q 10 35 12 32 L 28 10 Q 30 7 32 7 Z"
            {...svgCommon}
          />
        </svg>
      );
    case "aiService":
      return (
        <svg viewBox="0 0 64 40" width="90" height="56">
          <path
            d="M 32 7 Q 34 7 36 10 L 52 32 Q 54 35 50 35 L 14 35 Q 10 35 12 32 L 28 10 Q 30 7 32 7 Z"
            {...svgCommon}
          />
          <circle cx="32" cy="24" r="3.5" fill="#111827" />
        </svg>
      );
    case "application":
    case "aiApplication":
      return (
        <svg viewBox="0 0 64 40" width="90" height="56">
          <rect x="10" y="6" width="44" height="28" rx="8" {...svgCommon} />
          {type === "aiApplication" ? (
            <circle cx="32" cy="20" r="3.5" fill="#111827" />
          ) : null}
        </svg>
      );
    case "identityProvider":
      return (
        <svg viewBox="0 0 64 40" width="90" height="56">
          <path
            d="M 16 30 Q 16 26 20 24 L 42 10 Q 46 8 48 12 L 48 30 Q 48 34 44 34 L 20 34 Q 16 34 16 30 Z"
            {...svgCommon}
          />
        </svg>
      );
    case "dataProvider":
    case "dataset":
      return (
        <svg viewBox="0 0 64 40" width="90" height="56">
          <ellipse cx="32" cy="10" rx="16" ry="6" {...svgCommon} />
          <path d="M16 10 v16 c0 4 7 8 16 8 s16-4 16-8 V10" {...svgCommon} />
          {type === "dataset" ? (
            <circle cx="32" cy="22" r="3.5" fill="#111827" />
          ) : null}
        </svg>
      );
    case "processUnit":
    case "aiProcess":
      return (
        <svg viewBox="0 0 64 40" width="90" height="56">
          <circle cx="32" cy="20" r="14" {...svgCommon} />
          {type === "aiProcess" ? (
            <circle cx="32" cy="20" r="3.5" fill="#111827" />
          ) : null}
        </svg>
      );
    case "securityRealm":
      return (
        <svg viewBox="0 0 64 40" width="90" height="56">
          <rect x="10" y="6" width="44" height="28" rx="6" {...svgCommon} />
          <path d="M44 6 L54 16" {...svgCommon} />
        </svg>
      );
    default:
      return null;
  }
}

function ArrowIcon({ kind }: { kind: "legacy" | "invocation" | "trust" }) {
  if (kind === "legacy") {
    return (
      <svg width="28" height="14" viewBox="0 0 28 14">
        <path
          d="M2 7 H26"
          stroke="#111827"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (kind === "invocation") {
    return (
      <svg width="28" height="14" viewBox="0 0 28 14">
        <path
          d="M2 7 H20"
          stroke="#111827"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="M20 2 L26 7 L20 12 Z" fill="#111827" />
      </svg>
    );
  }

  return (
    <svg width="28" height="14" viewBox="0 0 28 14">
      <path
        d="M2 7 H20"
        stroke="#111827"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M20 2 L26 7 L20 12 Z"
        fill="none"
        stroke="#111827"
        strokeWidth="2"
      />
    </svg>
  );
}

export default function WamNode({ data }: NodeProps<WamNodeData>) {
  const rotation = data.rotation ?? 0;

  return (
    <div className="wamNode" style={{ transform: `rotate(${rotation}deg)` }}>
      <div className="wamShapeBox">
        {/* Relation menu (3 arrow buttons) */}
        {data.showRelationMenu && data.onPickRelation && (
          <div
            className="wamRelationMenu"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="wamRelBtn"
              title="Legacy"
              onClick={() => data.onPickRelation?.("legacy")}
            >
              <ArrowIcon kind="legacy" />
            </button>
            <button
              className="wamRelBtn"
              title="Invocation"
              onClick={() => data.onPickRelation?.("invocation")}
            >
              <ArrowIcon kind="invocation" />
            </button>
            <button
              className="wamRelBtn"
              title="Trust"
              onClick={() => data.onPickRelation?.("trust")}
            >
              <ArrowIcon kind="trust" />
            </button>
          </div>
        )}

        {/* 4 side SOURCE handles */}
        <Handle
          className="wamHiddenHandle"
          type="source"
          position={Position.Top}
          id="sTop"
          isConnectable
        />
        <Handle
          className="wamHiddenHandle"
          type="source"
          position={Position.Right}
          id="sRight"
          isConnectable
        />
        <Handle
          className="wamHiddenHandle"
          type="source"
          position={Position.Bottom}
          id="sBottom"
          isConnectable
        />
        <Handle
          className="wamHiddenHandle"
          type="source"
          position={Position.Left}
          id="sLeft"
          isConnectable
        />

        {/* 4 corner SOURCE handles */}
        <Handle
          className="wamHiddenHandle wamCornerHandle tl"
          type="source"
          position={Position.Top}
          id="sTL"
          isConnectable
        />
        <Handle
          className="wamHiddenHandle wamCornerHandle tr"
          type="source"
          position={Position.Top}
          id="sTR"
          isConnectable
        />
        <Handle
          className="wamHiddenHandle wamCornerHandle br"
          type="source"
          position={Position.Bottom}
          id="sBR"
          isConnectable
        />
        <Handle
          className="wamHiddenHandle wamCornerHandle bl"
          type="source"
          position={Position.Bottom}
          id="sBL"
          isConnectable
        />

        {/* 4 side TARGET handles */}
        <Handle
          className="wamHiddenHandle"
          type="target"
          position={Position.Top}
          id="tTop"
          isConnectable
        />
        <Handle
          className="wamHiddenHandle"
          type="target"
          position={Position.Right}
          id="tRight"
          isConnectable
        />
        <Handle
          className="wamHiddenHandle"
          type="target"
          position={Position.Bottom}
          id="tBottom"
          isConnectable
        />
        <Handle
          className="wamHiddenHandle"
          type="target"
          position={Position.Left}
          id="tLeft"
          isConnectable
        />

        {/* 4 corner TARGET handles */}
        <Handle
          className="wamHiddenHandle wamCornerHandle tl"
          type="target"
          position={Position.Top}
          id="tTL"
          isConnectable
        />
        <Handle
          className="wamHiddenHandle wamCornerHandle tr"
          type="target"
          position={Position.Top}
          id="tTR"
          isConnectable
        />
        <Handle
          className="wamHiddenHandle wamCornerHandle br"
          type="target"
          position={Position.Bottom}
          id="tBR"
          isConnectable
        />
        <Handle
          className="wamHiddenHandle wamCornerHandle bl"
          type="target"
          position={Position.Bottom}
          id="tBL"
          isConnectable
        />

        <div className="wamShape">
          <Shape type={data.wamType} />
        </div>
      </div>

      <div className="wamLabel">{data.label}</div>
    </div>
  );
}
