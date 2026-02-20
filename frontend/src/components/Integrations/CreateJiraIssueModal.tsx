import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import "./CreateJiraIssueModal.css";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

interface JiraProject {
  id: string;
  key: string;
  name: string;
}

interface JiraIssueType {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
}

interface NodeData {
  label: string;
  type: string;
  description?: string;
}

interface CreateJiraIssueModalProps {
  open: boolean;
  onClose: () => void;
  nodeData: NodeData | null;
}

export default function CreateJiraIssueModal({
  open,
  onClose,
  nodeData,
}: CreateJiraIssueModalProps) {
  const { token } = useAuth();

  const [projects, setProjects] = useState<JiraProject[]>([]);
  const [issueTypes, setIssueTypes] = useState<JiraIssueType[]>([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedIssueType, setSelectedIssueType] = useState("");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingTypes, setLoadingTypes] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
    url?: string;
    key?: string;
  } | null>(null);

  // Track whether we've already initialized for this modal open
  const hasInitialized = useRef(false);

  // Pre-fill summary and description ONLY once when the modal first opens
  useEffect(() => {
    if (open && nodeData && !hasInitialized.current) {
      hasInitialized.current = true;
      setSummary(`Implement ${nodeData.label}`);
      setDescription(
        nodeData.description
          ? `${nodeData.description}\n\nNode Type: ${nodeData.type}\nNode Label: ${nodeData.label}`
          : `Architecture component: ${nodeData.label}\nNode Type: ${nodeData.type}`,
      );
      setResult(null);
    }
    if (!open) {
      hasInitialized.current = false;
    }
  }, [open, nodeData]);

  // Fetch projects when modal opens
  const fetchProjects = useCallback(async () => {
    if (!token) return;
    setLoadingProjects(true);
    try {
      const res = await fetch(`${API_BASE}/api/integrations/jira/projects`, {
        headers: { "auth-token": token },
      });
      const data = await res.json();
      setProjects(data.projects || []);
    } catch (error) {
      console.error("Failed to fetch projects:", error);
    } finally {
      setLoadingProjects(false);
    }
  }, [token]);

  useEffect(() => {
    if (open) {
      fetchProjects();
      setSelectedProject("");
      setSelectedIssueType("");
      setIssueTypes([]);
    }
  }, [open, fetchProjects]);

  // Fetch issue types when project is selected
  const fetchIssueTypes = useCallback(
    async (projectKey: string) => {
      if (!token || !projectKey) return;
      setLoadingTypes(true);
      try {
        const res = await fetch(
          `${API_BASE}/api/integrations/jira/projects/${projectKey}/issue-types`,
          { headers: { "auth-token": token } },
        );
        const data = await res.json();
        setIssueTypes(data.issueTypes || []);
        if (data.issueTypes?.length > 0) {
          setSelectedIssueType(data.issueTypes[0].id);
        }
      } catch (error) {
        console.error("Failed to fetch issue types:", error);
      } finally {
        setLoadingTypes(false);
      }
    },
    [token],
  );

  const handleProjectChange = (projectKey: string) => {
    setSelectedProject(projectKey);
    setSelectedIssueType("");
    setIssueTypes([]);
    if (projectKey) {
      fetchIssueTypes(projectKey);
    }
  };

  const handleSubmit = async () => {
    if (!token || !selectedProject || !selectedIssueType || !summary) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(`${API_BASE}/api/integrations/jira/issues`, {
        method: "POST",
        headers: {
          "auth-token": token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          projectKey: selectedProject,
          issueType: selectedIssueType,
          summary,
          description,
          nodeData: nodeData
            ? {
                type: nodeData.type,
                label: nodeData.label,
                description: nodeData.description,
              }
            : undefined,
        }),
      });

      const data = await res.json();

      if (data.success) {
        setResult({
          success: true,
          message: `Issue ${data.issue.key} created successfully!`,
          url: data.issue.url,
          key: data.issue.key,
        });
      } else {
        setResult({
          success: false,
          message: data.error || "Failed to create issue.",
        });
      }
    } catch (error) {
      console.error("Create issue error:", error);
      setResult({
        success: false,
        message: "Failed to create Jira issue. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="jira-modal-overlay" onClick={onClose}>
      <div className="jira-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="jira-modal-header">
          <div className="jira-modal-header-left">
            <div className="jira-modal-icon">
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                width="20"
                height="20"
              >
                <path d="M11.571 11.513H0a5.218 5.218 0 0 0 5.232 5.215h2.13v2.057A5.215 5.215 0 0 0 12.575 24V12.518a1.005 1.005 0 0 0-1.005-1.005zm5.723-5.756H5.736a5.215 5.215 0 0 0 5.215 5.214h2.129v2.058a5.218 5.218 0 0 0 5.215 5.214V6.758a1.001 1.001 0 0 0-1.001-1.001zM23.013 0H11.455a5.215 5.215 0 0 0 5.215 5.215h2.129v2.057A5.215 5.215 0 0 0 24 12.483V1.005A1.005 1.005 0 0 0 23.013 0z" />
              </svg>
            </div>
            <h2>Create Jira Issue</h2>
          </div>
          <button className="jira-modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        {/* Result banner */}
        {result && (
          <div
            className={`jira-modal-result ${result.success ? "success" : "error"}`}
          >
            {result.success ? "✅" : "⚠️"} {result.message}
            {result.url && (
              <a
                href={result.url}
                target="_blank"
                rel="noopener noreferrer"
                className="jira-issue-link"
              >
                Open {result.key} in Jira →
              </a>
            )}
          </div>
        )}

        {/* Node info chip */}
        {nodeData && (
          <div className="jira-node-chip">
            <span className="chip-label">From Node:</span>
            <span className="chip-type">{nodeData.type}</span>
            <span className="chip-name">{nodeData.label}</span>
          </div>
        )}

        {/* Form */}
        <div className="jira-modal-body">
          {/* Project */}
          <div className="jira-field">
            <label>Project *</label>
            {loadingProjects ? (
              <div className="jira-field-loading">Loading projects...</div>
            ) : (
              <select
                value={selectedProject}
                onChange={(e) => handleProjectChange(e.target.value)}
              >
                <option value="">Select a project...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.key}>
                    {p.key} — {p.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Issue Type */}
          {selectedProject && (
            <div className="jira-field">
              <label>Issue Type *</label>
              {loadingTypes ? (
                <div className="jira-field-loading">Loading issue types...</div>
              ) : (
                <select
                  value={selectedIssueType}
                  onChange={(e) => setSelectedIssueType(e.target.value)}
                >
                  <option value="">Select type...</option>
                  {issueTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Summary */}
          <div className="jira-field">
            <label>Summary *</label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Issue summary..."
            />
          </div>

          {/* Description */}
          <div className="jira-field">
            <label>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add more details..."
              rows={4}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="jira-modal-footer">
          <button className="jira-btn-cancel" onClick={onClose}>
            {result?.success ? "Close" : "Cancel"}
          </button>
          {!result?.success && (
            <button
              className="jira-btn-create"
              onClick={handleSubmit}
              disabled={
                loading || !selectedProject || !selectedIssueType || !summary
              }
            >
              {loading ? (
                <>
                  <span className="jira-btn-spinner" /> Creating...
                </>
              ) : (
                "Create Issue"
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
