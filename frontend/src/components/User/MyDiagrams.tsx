import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./MyDiagrams.css";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

type DiagramSummary = {
  _id: string;
  name: string;
  description?: string;
  type?: string;
  tags?: string[];
  diagramData?: {
    nodes?: any[];
    edges?: any[];
  };
  createdAt: string;
};

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.max(0, now - then);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

type MyDiagramsProps = {
  onLoadDiagram: (diagramData: { nodes: any[]; edges: any[] }) => void;
};

export default function MyDiagrams({ onLoadDiagram }: MyDiagramsProps) {
  const navigate = useNavigate();
  const [diagrams, setDiagrams] = useState<DiagramSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("auth-token");
    if (!token) {
      setError("Not authenticated");
      setLoading(false);
      return;
    }

    fetch(`${API_BASE}/api/my-diagrams?limit=8`, {
      headers: { "auth-token": token },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch diagrams");
        return res.json();
      })
      .then((data) => {
        setDiagrams(data.diagrams ?? []);
      })
      .catch((err) => {
        console.error(err);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleLoad = async (diagramId: string) => {
    setLoadingId(diagramId);
    try {
      const res = await fetch(`${API_BASE}/api/diagrams/${diagramId}`);
      if (!res.ok) throw new Error("Failed to fetch diagram");
      const data = await res.json();

      if (data.diagram?.diagramData) {
        onLoadDiagram(data.diagram.diagramData);
        navigate("/");
      }
    } catch (err) {
      console.error("Load error:", err);
    } finally {
      setLoadingId(null);
    }
  };

  const handleDelete = (diagramId: string, diagramName: string) => {
    setConfirmDelete({ id: diagramId, name: diagramName });
  };

  const confirmAndDelete = async () => {
    if (!confirmDelete) return;

    setDeletingId(confirmDelete.id);
    setConfirmDelete(null);
    try {
      const token = localStorage.getItem("auth-token");
      const res = await fetch(`${API_BASE}/api/diagrams/${confirmDelete.id}`, {
        method: "DELETE",
        headers: { "auth-token": token || "" },
      });
      if (!res.ok) throw new Error("Failed to delete diagram");

      setDiagrams((prev) => prev.filter((d) => d._id !== confirmDelete.id));
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="myDiagramsPage">
      <div className="mdPageContainer">
        {/* Header */}
        <div className="mdPageHeader">
          <div>
            <h1 className="mdPageTitle">My Diagrams</h1>
            <p className="mdPageSubtitle">Your latest saved diagrams</p>
          </div>
          <button className="mdBackBtn" onClick={() => navigate("/")}>
            Back to Canvas
          </button>
        </div>

        {/* Content */}
        <div className="mdPageContent">
          {loading && (
            <div className="mdGrid">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="mdSkeleton" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="mdEmpty">
              <div className="mdEmptyIcon">!</div>
              <p className="mdEmptyTitle">Something went wrong</p>
              <p className="mdEmptyText">{error}</p>
            </div>
          )}

          {!loading && !error && diagrams.length === 0 && (
            <div className="mdEmpty">
              <div className="mdEmptyIcon">&mdash;</div>
              <p className="mdEmptyTitle">No diagrams yet</p>
              <p className="mdEmptyText">
                Create a diagram on the canvas and save it to see it here.
              </p>
            </div>
          )}

          {!loading && !error && diagrams.length > 0 && (
            <div className="mdGrid">
              {diagrams.map((d) => {
                const nodeCount = d.diagramData?.nodes?.length ?? 0;
                const edgeCount = d.diagramData?.edges?.length ?? 0;
                const isLoadingThis = loadingId === d._id;
                return (
                  <div key={d._id} className="mdCard">
                    <h3 className="mdCardName" title={d.name}>
                      {d.name}
                    </h3>
                    {d.description && (
                      <p className="mdCardDesc">{d.description}</p>
                    )}

                    <div className="mdCardMeta">
                      {d.type && <span className="mdBadge">{d.type}</span>}
                      {d.tags?.slice(0, 3).map((tag) => (
                        <span key={tag} className="mdTag">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="mdCardFooter">
                      <div className="mdStats">
                        <span className="mdStat">{nodeCount} nodes</span>
                        <span className="mdStat">{edgeCount} edges</span>
                      </div>
                      <span className="mdTime">{timeAgo(d.createdAt)}</span>
                    </div>

                    <div className="mdCardActions">
                      <button
                        className="mdLoadBtn"
                        onClick={() => handleLoad(d._id)}
                        disabled={!!loadingId || !!deletingId}
                        title="Load this diagram onto the canvas"
                      >
                        {isLoadingThis ? "Loading..." : "Load to Canvas"}
                      </button>
                      <button
                        className="mdDeleteBtn"
                        onClick={() => handleDelete(d._id, d.name)}
                        disabled={!!loadingId || !!deletingId}
                        title="Delete this diagram"
                      >
                        {deletingId === d._id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          className="mdConfirmOverlay"
          onClick={() => setConfirmDelete(null)}
        >
          <div className="mdConfirmDialog" onClick={(e) => e.stopPropagation()}>
            <div className="mdConfirmIcon">
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#dc2626"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </div>
            <h3 className="mdConfirmTitle">Delete Diagram</h3>
            <p className="mdConfirmText">
              Are you sure you want to delete{" "}
              <strong>"{confirmDelete.name}"</strong>? This action cannot be
              undone.
            </p>
            <div className="mdConfirmActions">
              <button
                className="mdConfirmCancelBtn"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button className="mdConfirmDeleteBtn" onClick={confirmAndDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
