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

                    <button
                      className="mdLoadBtn"
                      onClick={() => handleLoad(d._id)}
                      disabled={!!loadingId}
                      title="Load this diagram onto the canvas"
                    >
                      {isLoadingThis ? "Loading..." : "Load to Canvas"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
