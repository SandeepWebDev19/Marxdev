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
  onGitHubPush?: () => void;
  onConfluencePublish?: () => void;
}

export function CanvasToolbar({
  mode,
  setMode,
  onUndo,
  onRedo,
  onDelete,
  canUndo,
  canRedo,
  onGitHubPush,
  onConfluencePublish,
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

      {onGitHubPush && (
        <>
          <div className="toolbar-divider" />
          <button
            className="toolbar-btn"
            onClick={onGitHubPush}
            title="Push to GitHub"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
          </button>
        </>
      )}
      {onConfluencePublish && (
        <>
          <div className="toolbar-divider" />
          <button
            className="toolbar-btn"
            onClick={onConfluencePublish}
            title="Publish to Confluence"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M11.996 23.951c-4.48-2.618-9.362-7.238-11.884-11.603a1.077 1.077 0 0 1 .521-1.488 1.082 1.082 0 0 1 .414-.083c3.085 0 8.01 4.542 10.95 7.155a1.037 1.037 0 0 0 1.34 0c2.94-2.613 7.846-7.155 10.95-7.155.141 0 .28.028.414.083a1.08 1.08 0 0 1 .697 1.134c-.116.326-.356.592-.66.745-.044.02-3.35 1.706-6.426 5.86-1.554 2.1-3.645 4.305-6.316 5.352zm0-23.902C16.476 2.667 21.36 7.287 23.88 11.652a1.076 1.076 0 0 1-.52 1.487 1.081 1.081 0 0 1-.415.083c-3.084 0-8.01-4.542-10.949-7.155a1.038 1.038 0 0 0-1.34 0C7.717 8.68 2.81 13.222-.29 13.222a1.088 1.088 0 0 1-.413-.083 1.08 1.08 0 0 1-.698-1.134 1.085 1.085 0 0 1 .661-.745c.045-.02 3.35-1.706 6.426-5.86C7.24 3.298 9.332 1.093 12.003.048h-.008z" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}
