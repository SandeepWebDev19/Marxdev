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
              <path d="M1.977 13.153c-.166.278-.32.564-.48.834-.592 1.014-1.234 2.086-.82 2.86l3.033 5.288a1.07 1.07 0 0 0 .936.555c.387 0 .746-.208.936-.555 0 0 3.26-5.718 6.914-5.718 3.328 0 6.205 5.412 6.205 5.412.19.347.55.555.937.555a1.07 1.07 0 0 0 .936-.555l3.043-5.288c.414-.774-.228-1.846-.82-2.86-.16-.27-.314-.556-.48-.834-2.874-4.809-7.089-7.693-11.883-7.693-4.775 0-8.576 2.613-11.457 7.999zM22.033 10.847c.166-.278.32-.564.48-.834.592-1.014 1.234-2.086.82-2.86L20.3 1.866A1.07 1.07 0 0 0 19.364 1.31a1.07 1.07 0 0 0-.936.555s-3.26 5.718-6.914 5.718C8.186 7.583 5.31 2.171 5.31 2.171A1.07 1.07 0 0 0 4.372 1.616a1.07 1.07 0 0 0-.936.555L.393 7.46c-.414.774.228 1.846.82 2.86.16.27.314.556.48.834 2.874 4.809 7.089 7.693 11.883 7.693 4.775 0 8.576-2.613 11.457-7.999z" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}
