import React from "react";
import { MousePointer2, Hand, Undo2, Redo2, Trash2 } from "lucide-react";
import "./CanvasToolbar.css";

interface CanvasToolbarProps {
  mode: "select" | "pan";
  setMode: (mode: "select" | "pan") => void;
  onUndo: () => void;
  onRedo: () => void;
  onDelete: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export function CanvasToolbar({
  mode,
  setMode,
  onUndo,
  onRedo,
  onDelete,
  canUndo,
  canRedo,
}: CanvasToolbarProps) {
  return (
    <div className="canvas-toolbar">
      <button
        className={`toolbar-btn ${mode === "select" ? "active" : ""}`}
        onClick={() => setMode("select")}
        title="Select Mode"
      >
        <MousePointer2 size={18} />
      </button>
      <button
        className={`toolbar-btn ${mode === "pan" ? "active" : ""}`}
        onClick={() => setMode("pan")}
        title="Pan Mode"
      >
        <Hand size={18} />
      </button>

      <div className="toolbar-divider" />

      <button
        className="toolbar-btn"
        onClick={onUndo}
        disabled={!canUndo}
        title="Undo"
      >
        <Undo2 size={18} />
      </button>
      <button
        className="toolbar-btn"
        onClick={onRedo}
        disabled={!canRedo}
        title="Redo"
      >
        <Redo2 size={18} />
      </button>

      <div className="toolbar-divider" />

      <button
        className="toolbar-btn danger"
        onClick={onDelete}
        title="Delete Selected"
      >
        <Trash2 size={18} />
      </button>
    </div>
  );
}
