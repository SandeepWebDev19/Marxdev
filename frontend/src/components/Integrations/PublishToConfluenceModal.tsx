import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import "./PublishToConfluenceModal.css";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

interface ConfluenceSpace {
  id: string;
  key: string;
  name: string;
}

interface PublishToConfluenceModalProps {
  open: boolean;
  onClose: () => void;
  diagramData?: {
    nodes: any[];
    edges: any[];
    imageData?: string;
  } | null;
}

export default function PublishToConfluenceModal({
  open,
  onClose,
  diagramData,
}: PublishToConfluenceModalProps) {
  const { token } = useAuth();

  const [spaces, setSpaces] = useState<ConfluenceSpace[]>([]);
  const [selectedSpace, setSelectedSpace] = useState("");
  const [pageTitle, setPageTitle] = useState("");
  const [pageDescription, setPageDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingSpaces, setLoadingSpaces] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
    url?: string;
    title?: string;
  } | null>(null);

  const hasInitialized = useRef(false);

  // Pre-fill title and description when modal first opens
  useEffect(() => {
    if (open && diagramData && !hasInitialized.current) {
      hasInitialized.current = true;
      setPageTitle(`Architecture Diagram — ${new Date().toLocaleDateString()}`);
      setPageDescription("");
      setResult(null);
    }
    if (!open) {
      hasInitialized.current = false;
    }
  }, [open, diagramData]);

  // Fetch spaces when modal opens
  const fetchSpaces = useCallback(async () => {
    if (!token) return;
    setLoadingSpaces(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/integrations/confluence/spaces`,
        {
          headers: { "auth-token": token },
        },
      );
      const data = await res.json();
      setSpaces(data.spaces || []);
    } catch (error) {
      console.error("Failed to fetch spaces:", error);
    } finally {
      setLoadingSpaces(false);
    }
  }, [token]);

  useEffect(() => {
    if (open) {
      fetchSpaces();
      setSelectedSpace("");
    }
  }, [open, fetchSpaces]);

  const handleSubmit = async () => {
    if (!token || !selectedSpace || !pageTitle) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(`${API_BASE}/api/integrations/confluence/pages`, {
        method: "POST",
        headers: {
          "auth-token": token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          spaceId: selectedSpace,
          title: pageTitle,
          description: pageDescription,
          imageData: diagramData?.imageData,
          diagramData: diagramData
            ? {
                nodes: diagramData.nodes.map((n) => ({
                  id: n.id,
                  label: n.data?.label,
                  type: n.data?.wamType,
                  description: n.data?.description,
                })),
                edges: diagramData.edges.map((e) => ({
                  id: e.id,
                  from: e.source,
                  to: e.target,
                  label: e.label,
                  type: e.data?.linkType,
                })),
              }
            : undefined,
        }),
      });

      const data = await res.json();

      if (data.success) {
        setResult({
          success: true,
          message: `Page "${data.page.title}" created successfully!`,
          url: data.page.url,
          title: data.page.title,
        });
      } else {
        setResult({
          success: false,
          message: data.error || "Failed to create page.",
        });
      }
    } catch (error) {
      console.error("Create page error:", error);
      setResult({
        success: false,
        message: "Failed to create Confluence page. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="confluence-modal-overlay" onClick={onClose}>
      <div className="confluence-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="confluence-modal-header">
          <div className="confluence-modal-header-left">
            <div className="confluence-modal-icon">
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                width="20"
                height="20"
              >
                <path d="M11.996 23.951c-4.48-2.618-9.362-7.238-11.884-11.603a1.077 1.077 0 0 1 .521-1.488 1.082 1.082 0 0 1 .414-.083c3.085 0 8.01 4.542 10.95 7.155a1.037 1.037 0 0 0 1.34 0c2.94-2.613 7.846-7.155 10.95-7.155.141 0 .28.028.414.083a1.08 1.08 0 0 1 .697 1.134c-.116.326-.356.592-.66.745-.044.02-3.35 1.706-6.426 5.86-1.554 2.1-3.645 4.305-6.316 5.352zm0-23.902C16.476 2.667 21.36 7.287 23.88 11.652a1.076 1.076 0 0 1-.52 1.487 1.081 1.081 0 0 1-.415.083c-3.084 0-8.01-4.542-10.949-7.155a1.038 1.038 0 0 0-1.34 0C7.717 8.68 2.81 13.222-.29 13.222a1.088 1.088 0 0 1-.413-.083 1.08 1.08 0 0 1-.698-1.134 1.085 1.085 0 0 1 .661-.745c.045-.02 3.35-1.706 6.426-5.86C7.24 3.298 9.332 1.093 12.003.048h-.008z" />
              </svg>
            </div>
            <h2>Publish to Confluence</h2>
          </div>
          <button className="confluence-modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        {/* Result banner */}
        {result && (
          <div
            className={`confluence-modal-result ${result.success ? "success" : "error"}`}
          >
            {result.success ? "✅" : "⚠️"} {result.message}
            {result.url && (
              <a
                href={result.url}
                target="_blank"
                rel="noopener noreferrer"
                className="confluence-page-link"
              >
                Open in Confluence →
              </a>
            )}
          </div>
        )}

        {/* Form */}
        <div className="confluence-modal-body">
          {/* Space */}
          <div className="confluence-field">
            <label>Space *</label>
            {loadingSpaces ? (
              <div className="confluence-field-loading">Loading spaces...</div>
            ) : (
              <select
                value={selectedSpace}
                onChange={(e) => setSelectedSpace(e.target.value)}
              >
                <option value="">Select a space...</option>
                {spaces.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.key} — {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Page Title */}
          <div className="confluence-field">
            <label>Page Title *</label>
            <input
              type="text"
              value={pageTitle}
              onChange={(e) => setPageTitle(e.target.value)}
              placeholder="Enter page title..."
            />
          </div>

          {/* Description */}
          <div className="confluence-field">
            <label>Description</label>
            <textarea
              value={pageDescription}
              onChange={(e) => setPageDescription(e.target.value)}
              placeholder="Add more details..."
              rows={4}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="confluence-modal-footer">
          <button className="confluence-btn-cancel" onClick={onClose}>
            {result?.success ? "Close" : "Cancel"}
          </button>
          {!result?.success && (
            <button
              className="confluence-btn-create"
              onClick={handleSubmit}
              disabled={loading || !selectedSpace || !pageTitle}
            >
              {loading ? (
                <>
                  <span className="confluence-btn-spinner" /> Publishing...
                </>
              ) : (
                "Publish Page"
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
