import React from "react";
import "./WamPalette.css";

export type WamElementType =
  | "securityRealm"
  | "identityProvider"
  | "application"
  | "service"
  | "dataProvider"
  | "processUnit";

type PaletteItem = {
  type: WamElementType;
  label: string;
};

const ITEMS: PaletteItem[] = [
  { type: "securityRealm", label: "Security Realm" },
  { type: "identityProvider", label: "Identity Provider" },
  { type: "application", label: "Application" },
  { type: "service", label: "Service" },
  { type: "dataProvider", label: "Data Provider" },
  { type: "processUnit", label: "Process Unit" },
];

// Minimal SVG icons (simple, readable placeholders you can refine later)
function Icon({ type }: { type: WamElementType }) {
  switch (type) {
    case "securityRealm":
      return (
        <svg viewBox="0 0 64 40" className="wamIcon">
          <rect x="2" y="2" width="60" height="36" rx="6" fill="none" stroke="currentColor" strokeWidth="3" />
          <line x1="46" y1="2" x2="62" y2="18" stroke="currentColor" strokeWidth="3" />
        </svg>
      );
    case "identityProvider":
        return (
            <svg viewBox="0 0 64 40" className="wamIcon">
            <path
                d="
                M 14 30
                A 6 6 0 0 1 20 24
                L 42 10
                A 6 6 0 0 1 50 16
                L 50 30
                A 6 6 0 0 1 44 36
                L 20 36
                A 6 6 0 0 1 14 30
                Z
                "
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            </svg>
        );
    case "application":
      return (
        <svg viewBox="0 0 64 40" className="wamIcon">
          <rect x="10" y="4" width="44" height="32" rx="8" fill="none" stroke="currentColor" strokeWidth="3" />
        </svg>
      );
    case "service":
    return (
        <svg viewBox="0 0 64 40" className="wamIcon">
        <path
            d="
            M 32 8
            Q 34 8 35 10
            L 52 28
            Q 54 30 52 32
            Q 50 34 48 32
            L 16 32
            Q 14 34 12 32
            Q 10 30 12 28
            L 29 10
            Q 30 8 32 8
            Z
            "
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
        />
        </svg>
    );
    case "dataProvider":
      return (
        <svg viewBox="0 0 64 40" className="wamIcon">
          <ellipse cx="32" cy="8" rx="18" ry="6" fill="none" stroke="currentColor" strokeWidth="3" />
          <path d="M14 8 v20 c0 4 8 8 18 8 s18-4 18-8 V8" fill="none" stroke="currentColor" strokeWidth="3" />
        </svg>
      );
    case "processUnit":
      return (
        <svg viewBox="0 0 64 40" className="wamIcon">
          <circle cx="32" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="3" />
        </svg>
      );
    default:
      return null;
  }
}

export default function WamPalette() {
  const onDragStart = (event: React.DragEvent<HTMLDivElement>, item: PaletteItem) => {
    // React Flow expects this MIME type
    event.dataTransfer.setData("application/reactflow", item.type);
    // Optional metadata (label) for creating the node
    event.dataTransfer.setData("wam/label", item.label);
    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <div className="wamPalette">
      <div className="wamPaletteHeader">WAM Elements</div>

      <div className="wamPaletteGrid">
        {ITEMS.map((item) => (
          <div
            key={item.type}
            className="wamPaletteItem"
            draggable
            onDragStart={(e) => onDragStart(e, item)}
            title={`Drag: ${item.label}`}
          >
            <div className="wamPaletteIconWrap">
              <Icon type={item.type} />
            </div>
            <div className="wamPaletteLabel">{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
