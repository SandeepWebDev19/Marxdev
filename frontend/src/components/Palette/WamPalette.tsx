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
          <path d="M6 34 L6 18 Q6 8 18 8 L50 8 L50 34 Z" fill="none" stroke="currentColor" strokeWidth="3" />
          <path d="M6 34 L36 34" fill="none" stroke="currentColor" strokeWidth="3" />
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
            d="M32 4
               C44 4 54 14 54 22
               C54 32 46 36 32 36
               C18 36 10 32 10 22
               C10 14 20 4 32 4 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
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
