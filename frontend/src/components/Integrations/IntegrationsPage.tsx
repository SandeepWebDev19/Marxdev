import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./IntegrationsPage.css";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

interface JiraStatus {
  connected: boolean;
  siteUrl?: string;
  connectedAt?: string;
  message?: string;
}

interface JiraProject {
  id: string;
  key: string;
  name: string;
  avatarUrl?: string;
}

interface JiraIssue {
  id: string;
  key: string;
  summary: string;
  status: string;
  statusColor: string;
  issueType: string;
  issueTypeIcon: string;
  priority: string;
  assignee?: string;
  url: string;
}

interface GitHubStatus {
  connected: boolean;
  username?: string;
  avatarUrl?: string;
  connectedAt?: string;
  message?: string;
}

interface GitHubRepo {
  id: number;
  name: string;
  fullName: string;
  description: string;
  private: boolean;
  url: string;
  defaultBranch: string;
  updatedAt: string;
}

export default function IntegrationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { token } = useAuth();

  // State
  const [jiraStatus, setJiraStatus] = useState<JiraStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Jira Projects & Issues
  const [projects, setProjects] = useState<JiraProject[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>("");
  const [issues, setIssues] = useState<JiraIssue[]>([]);
  const [loadingIssues, setLoadingIssues] = useState(false);

  // GitHub State
  const [githubStatus, setGithubStatus] = useState<GitHubStatus | null>(null);
  const [githubRepos, setGithubRepos] = useState<GitHubRepo[]>([]);
  const [connectingGithub, setConnectingGithub] = useState(false);

  // Check for callback messages
  useEffect(() => {
    const jiraParam = searchParams.get("jira");
    const githubParam = searchParams.get("github");
    const errorParam = searchParams.get("error");

    if (jiraParam === "connected") {
      setMessage({ type: "success", text: "Jira connected successfully!" });
      navigate("/integrations", { replace: true });
    } else if (githubParam === "connected") {
      setMessage({ type: "success", text: "GitHub connected successfully!" });
      navigate("/integrations", { replace: true });
    } else if (errorParam) {
      const errorMessages: Record<string, string> = {
        no_jira_sites: "No Jira sites found for your account.",
        callback_failed: "Failed to connect. Please try again.",
        missing_params: "Invalid callback. Please try again.",
        no_token: "Failed to get access token. Please try again.",
      };
      setMessage({
        type: "error",
        text:
          errorMessages[errorParam] || "Connection failed. Please try again.",
      });
      navigate("/integrations", { replace: true });
    }
  }, [searchParams, navigate]);

  // Fetch Jira status
  const fetchJiraStatus = useCallback(async () => {
    if (!token) return;

    try {
      const res = await fetch(`${API_BASE}/api/integrations/jira/status`, {
        headers: { "auth-token": token },
      });
      const data = await res.json();
      setJiraStatus(data);

      if (data.connected) {
        fetchProjects();
      }
    } catch (error) {
      console.error("Failed to fetch Jira status:", error);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchJiraStatus();
  }, [fetchJiraStatus]);

  // Fetch Jira projects
  const fetchProjects = async () => {
    if (!token) return;

    try {
      const res = await fetch(`${API_BASE}/api/integrations/jira/projects`, {
        headers: { "auth-token": token },
      });
      const data = await res.json();
      setProjects(data.projects || []);
    } catch (error) {
      console.error("Failed to fetch projects:", error);
    }
  };

  // Fetch issues for selected project
  const fetchIssues = async (projectKey: string) => {
    if (!token || !projectKey) return;

    setLoadingIssues(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/integrations/jira/search?projectKey=${projectKey}`,
        { headers: { "auth-token": token } },
      );
      const data = await res.json();
      setIssues(data.issues || []);
    } catch (error) {
      console.error("Failed to fetch issues:", error);
    } finally {
      setLoadingIssues(false);
    }
  };

  // Connect to Jira
  const handleConnectJira = async () => {
    if (!token) return;

    setConnecting(true);
    try {
      const res = await fetch(`${API_BASE}/api/integrations/jira/auth-url`, {
        headers: { "auth-token": token },
      });
      const data = await res.json();

      if (data.authUrl) {
        // Redirect to Jira OAuth
        window.location.href = data.authUrl;
      } else {
        setMessage({
          type: "error",
          text: data.error || "Failed to start Jira connection.",
        });
        setConnecting(false);
      }
    } catch (error) {
      console.error("Connect error:", error);
      setMessage({ type: "error", text: "Failed to connect to Jira." });
      setConnecting(false);
    }
  };

  // Disconnect Jira
  const handleDisconnectJira = async () => {
    if (!token) return;

    try {
      const res = await fetch(`${API_BASE}/api/integrations/jira/disconnect`, {
        method: "POST",
        headers: { "auth-token": token },
      });
      const data = await res.json();

      if (data.success) {
        setJiraStatus({ connected: false });
        setProjects([]);
        setIssues([]);
        setMessage({
          type: "success",
          text: "Jira disconnected successfully.",
        });
      }
    } catch (error) {
      console.error("Disconnect error:", error);
      setMessage({ type: "error", text: "Failed to disconnect Jira." });
    }
  };

  // Handle project selection
  const handleProjectChange = (projectKey: string) => {
    setSelectedProject(projectKey);
    if (projectKey) {
      fetchIssues(projectKey);
    } else {
      setIssues([]);
    }
  };

  // ============ GitHub Functions ============

  // Fetch GitHub status
  const fetchGithubStatus = useCallback(async () => {
    if (!token) return;

    try {
      const res = await fetch(`${API_BASE}/api/integrations/github/status`, {
        headers: { "auth-token": token },
      });
      const data = await res.json();
      setGithubStatus(data);

      if (data.connected) {
        fetchGithubRepos();
      }
    } catch (error) {
      console.error("Failed to fetch GitHub status:", error);
    }
  }, [token]);

  // Fetch GitHub repos
  const fetchGithubRepos = async () => {
    if (!token) return;

    try {
      const res = await fetch(`${API_BASE}/api/integrations/github/repos`, {
        headers: { "auth-token": token },
      });
      const data = await res.json();
      setGithubRepos(data.repos || []);
    } catch (error) {
      console.error("Failed to fetch repos:", error);
    }
  };

  // Connect GitHub
  const handleConnectGithub = async () => {
    if (!token) return;

    setConnectingGithub(true);
    try {
      const res = await fetch(`${API_BASE}/api/integrations/github/auth-url`, {
        headers: { "auth-token": token },
      });
      const data = await res.json();

      if (data.authUrl) {
        window.location.href = data.authUrl;
      } else {
        setMessage({
          type: "error",
          text: data.error || "Failed to start GitHub connection.",
        });
        setConnectingGithub(false);
      }
    } catch (error) {
      console.error("Connect error:", error);
      setMessage({ type: "error", text: "Failed to connect to GitHub." });
      setConnectingGithub(false);
    }
  };

  // Disconnect GitHub
  const handleDisconnectGithub = async () => {
    if (!token) return;

    try {
      const res = await fetch(
        `${API_BASE}/api/integrations/github/disconnect`,
        {
          method: "POST",
          headers: { "auth-token": token },
        },
      );
      const data = await res.json();

      if (data.success) {
        setGithubStatus({ connected: false });
        setGithubRepos([]);
        setMessage({
          type: "success",
          text: "GitHub disconnected successfully.",
        });
      }
    } catch (error) {
      console.error("Disconnect error:", error);
      setMessage({ type: "error", text: "Failed to disconnect GitHub." });
    }
  };

  // Fetch GitHub status on mount
  useEffect(() => {
    fetchGithubStatus();
  }, [fetchGithubStatus]);

  if (loading) {
    return (
      <div className="integrations-page">
        <div className="integrations-loading">
          <div className="loading-spinner" />
          <p>Loading integrations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="integrations-page">
      <div className="integrations-container">
        {/* Back Button */}
        <button className="back-button" onClick={() => navigate(-1)}>
          ← Back
        </button>

        {/* Header */}
        <div className="integrations-header">
          <h1 className="integrations-title">
            <span className="gradient-text">Integrations</span>
          </h1>
          <p className="integrations-subtitle">
            Connect ArchiFlow with your favorite tools to streamline your
            workflow
          </p>
        </div>

        {/* Message */}
        {message && (
          <div className={`integration-message ${message.type}`}>
            {message.type === "success" ? "✅" : "⚠️"} {message.text}
            <button className="message-close" onClick={() => setMessage(null)}>
              ×
            </button>
          </div>
        )}

        {/* Integration Cards */}
        <div className="integrations-grid">
          {/* Jira Card */}
          <div
            className={`integration-card ${jiraStatus?.connected ? "connected" : ""}`}
          >
            <div className="card-header">
              <div className="integration-logo jira">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M11.571 11.513H0a5.218 5.218 0 0 0 5.232 5.215h2.13v2.057A5.215 5.215 0 0 0 12.575 24V12.518a1.005 1.005 0 0 0-1.005-1.005zm5.723-5.756H5.736a5.215 5.215 0 0 0 5.215 5.214h2.129v2.058a5.218 5.218 0 0 0 5.215 5.214V6.758a1.001 1.001 0 0 0-1.001-1.001zM23.013 0H11.455a5.215 5.215 0 0 0 5.215 5.215h2.129v2.057A5.215 5.215 0 0 0 24 12.483V1.005A1.005 1.005 0 0 0 23.013 0z" />
                </svg>
              </div>
              <div className="integration-info">
                <h3>Jira</h3>
                <p>Project & Issue Tracking</p>
              </div>
              <div
                className={`status-badge ${jiraStatus?.connected ? "connected" : "disconnected"}`}
              >
                {jiraStatus?.connected ? "Connected" : "Not Connected"}
              </div>
            </div>

            <div className="card-body">
              {jiraStatus?.connected ? (
                <>
                  <div className="connection-info">
                    <span className="info-label">Connected to:</span>
                    <a
                      href={jiraStatus.siteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="info-value"
                    >
                      {jiraStatus.siteUrl?.replace("https://", "")}
                    </a>
                  </div>

                  {/* Project Selector */}
                  <div className="project-selector">
                    <label>Select Project:</label>
                    <select
                      value={selectedProject}
                      onChange={(e) => handleProjectChange(e.target.value)}
                    >
                      <option value="">Choose a project...</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.key}>
                          {project.key} - {project.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Issues List */}
                  {selectedProject && (
                    <div className="issues-section">
                      <h4>Recent Issues</h4>
                      {loadingIssues ? (
                        <div className="issues-loading">Loading issues...</div>
                      ) : issues.length > 0 ? (
                        <div className="issues-list">
                          {issues.slice(0, 5).map((issue) => (
                            <a
                              key={issue.id}
                              href={issue.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="issue-item"
                            >
                              <img
                                src={issue.issueTypeIcon}
                                alt={issue.issueType}
                                className="issue-type-icon"
                              />
                              <span className="issue-key">{issue.key}</span>
                              <span className="issue-summary">
                                {issue.summary}
                              </span>
                              <span
                                className={`issue-status ${issue.statusColor}`}
                              >
                                {issue.status}
                              </span>
                            </a>
                          ))}
                        </div>
                      ) : (
                        <p className="no-issues">
                          No issues found in this project.
                        </p>
                      )}
                    </div>
                  )}

                  <button
                    className="disconnect-button"
                    onClick={handleDisconnectJira}
                  >
                    Disconnect Jira
                  </button>
                </>
              ) : (
                <>
                  <p className="feature-description">
                    Connect your Jira account to:
                  </p>
                  <ul className="features-list">
                    <li>✓ Create issues from diagram nodes</li>
                    <li>✓ Link diagram elements to Jira tickets</li>
                    <li>✓ View project status in ArchiFlow</li>
                    <li>✓ Sync architecture decisions</li>
                  </ul>
                  <button
                    className="connect-button"
                    onClick={handleConnectJira}
                    disabled={connecting}
                  >
                    {connecting ? (
                      <>
                        <span className="btn-spinner" /> Connecting...
                      </>
                    ) : (
                      "Connect Jira"
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* GitHub Card */}
          <div
            className={`integration-card ${githubStatus?.connected ? "connected" : ""}`}
          >
            <div className="card-header">
              <div className="integration-logo github">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
              </div>
              <div className="integration-info">
                <h3>GitHub</h3>
                <p>Version Control & Repos</p>
              </div>
              <div
                className={`status-badge ${githubStatus?.connected ? "connected" : "disconnected"}`}
              >
                {githubStatus?.connected ? "Connected" : "Not Connected"}
              </div>
            </div>

            <div className="card-body">
              {githubStatus?.connected ? (
                <>
                  <div className="connection-info">
                    <span className="info-label">Connected as:</span>
                    <a
                      href={`https://github.com/${githubStatus.username}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="info-value"
                    >
                      @{githubStatus.username}
                    </a>
                  </div>

                  {/* Repos List */}
                  {githubRepos.length > 0 && (
                    <div className="issues-section">
                      <h4>Recent Repositories</h4>
                      <div className="issues-list">
                        {githubRepos.slice(0, 5).map((repo) => (
                          <a
                            key={repo.id}
                            href={repo.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="issue-item"
                          >
                            <span className="issue-key">
                              {repo.private ? "🔒" : "📂"}
                            </span>
                            <span className="issue-summary">{repo.name}</span>
                            <span className="issue-status blue-gray">
                              {repo.defaultBranch}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    className="disconnect-button"
                    onClick={handleDisconnectGithub}
                  >
                    Disconnect GitHub
                  </button>
                </>
              ) : (
                <>
                  <p className="feature-description">
                    Connect your GitHub account to:
                  </p>
                  <ul className="features-list">
                    <li>✓ View your repositories in ArchiFlow</li>
                    <li>✓ Store diagrams in repos (coming)</li>
                    <li>✓ Version control architectures (coming)</li>
                    <li>✓ Create issues from diagrams (coming)</li>
                  </ul>
                  <button
                    className="connect-button"
                    onClick={handleConnectGithub}
                    disabled={connectingGithub}
                  >
                    {connectingGithub ? (
                      <>
                        <span className="btn-spinner" /> Connecting...
                      </>
                    ) : (
                      "Connect GitHub"
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Premium Note */}
        <div className="premium-note">
          <span className="premium-icon">⚡</span>
          <p>
            Integrations are available for <strong>Premium</strong> subscribers.
            <button
              onClick={() => navigate("/pricing")}
              className="upgrade-link"
            >
              Upgrade now
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
