const express = require("express");
const router = express.Router();
const axios = require("axios");
const auth = require("../middleware/fetchuser");
const User = require("../models/User");

// Jira OAuth Configuration
const JIRA_CLIENT_ID = process.env.JIRA_CLIENT_ID;
const JIRA_CLIENT_SECRET = process.env.JIRA_CLIENT_SECRET;
const JIRA_REDIRECT_URI =
  process.env.JIRA_REDIRECT_URI ||
  "http://localhost:5000/api/integrations/jira/callback";

const JIRA_SCOPES = [
  "read:jira-work",
  "write:jira-work",
  "read:jira-user",
  "offline_access",
].join(" ");

// @route   GET /api/integrations/jira/status
// @desc    Check Jira connection status
// @access  Private
router.get("/jira/status", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const jiraIntegration = user.integrations?.jira;

    if (!jiraIntegration?.accessToken) {
      return res.json({
        connected: false,
        message: "Jira is not connected",
      });
    }

    // Verify the token is still valid by making a simple API call
    try {
      await axios.get("https://api.atlassian.com/me", {
        headers: {
          Authorization: `Bearer ${jiraIntegration.accessToken}`,
        },
      });

      return res.json({
        connected: true,
        siteUrl: jiraIntegration.siteUrl,
        connectedAt: jiraIntegration.connectedAt,
      });
    } catch (error) {
      // Token might be expired, try to refresh
      if (jiraIntegration.refreshToken) {
        const refreshed = await refreshJiraToken(user);
        if (refreshed) {
          return res.json({
            connected: true,
            siteUrl: jiraIntegration.siteUrl,
            connectedAt: jiraIntegration.connectedAt,
          });
        }
      }

      return res.json({
        connected: false,
        message: "Jira session expired. Please reconnect.",
      });
    }
  } catch (error) {
    console.error("Jira status error:", error);
    res.status(500).json({ error: "Failed to check Jira status" });
  }
});

// @route   GET /api/integrations/jira/auth-url
// @desc    Get Jira OAuth authorization URL
// @access  Private
router.get("/jira/auth-url", auth, async (req, res) => {
  try {
    if (!JIRA_CLIENT_ID) {
      return res.status(500).json({
        error: "Jira integration not configured. Please set JIRA_CLIENT_ID.",
      });
    }

    const state = Buffer.from(JSON.stringify({ userId: req.user.id })).toString(
      "base64",
    );

    const authUrl =
      `https://auth.atlassian.com/authorize?` +
      `audience=api.atlassian.com&` +
      `client_id=${JIRA_CLIENT_ID}&` +
      `scope=${encodeURIComponent(JIRA_SCOPES)}&` +
      `redirect_uri=${encodeURIComponent(JIRA_REDIRECT_URI)}&` +
      `state=${state}&` +
      `response_type=code&` +
      `prompt=consent`;

    res.json({ authUrl });
  } catch (error) {
    console.error("Auth URL error:", error);
    res.status(500).json({ error: "Failed to generate auth URL" });
  }
});

// @route   GET /api/integrations/jira/callback
// @desc    Handle Jira OAuth callback
// @access  Public (but validated via state)
router.get("/jira/callback", async (req, res) => {
  try {
    const { code, state, error: authError } = req.query;

    if (authError) {
      return res.redirect(
        `${process.env.FRONTEND_URL || "http://localhost:5173"}/integrations?error=${authError}`,
      );
    }

    if (!code || !state) {
      return res.redirect(
        `${process.env.FRONTEND_URL || "http://localhost:5173"}/integrations?error=missing_params`,
      );
    }

    // Decode state to get userId
    const stateData = JSON.parse(Buffer.from(state, "base64").toString());
    const userId = stateData.userId;

    // Exchange code for tokens
    const tokenResponse = await axios.post(
      "https://auth.atlassian.com/oauth/token",
      {
        grant_type: "authorization_code",
        client_id: JIRA_CLIENT_ID,
        client_secret: JIRA_CLIENT_SECRET,
        code,
        redirect_uri: JIRA_REDIRECT_URI,
      },
      {
        headers: { "Content-Type": "application/json" },
      },
    );

    const { access_token, refresh_token } = tokenResponse.data;

    // Get accessible resources (Jira sites)
    const resourcesResponse = await axios.get(
      "https://api.atlassian.com/oauth/token/accessible-resources",
      {
        headers: {
          Authorization: `Bearer ${access_token}`,
        },
      },
    );

    const resources = resourcesResponse.data;
    if (!resources || resources.length === 0) {
      return res.redirect(
        `${process.env.FRONTEND_URL || "http://localhost:5173"}/integrations?error=no_jira_sites`,
      );
    }

    // Use the first available Jira site
    const jiraSite = resources[0];

    // Update user with Jira integration data
    await User.findByIdAndUpdate(userId, {
      "integrations.jira": {
        accessToken: access_token,
        refreshToken: refresh_token,
        cloudId: jiraSite.id,
        siteUrl: jiraSite.url,
        connectedAt: new Date(),
      },
    });

    // Redirect to frontend with success
    res.redirect(
      `${process.env.FRONTEND_URL || "http://localhost:5173"}/integrations?jira=connected`,
    );
  } catch (error) {
    console.error("Jira callback error:", error.response?.data || error);
    res.redirect(
      `${process.env.FRONTEND_URL || "http://localhost:5173"}/integrations?error=callback_failed`,
    );
  }
});

// @route   POST /api/integrations/jira/disconnect
// @desc    Disconnect Jira integration
// @access  Private
router.post("/jira/disconnect", auth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, {
      "integrations.jira": {
        accessToken: null,
        refreshToken: null,
        cloudId: null,
        siteUrl: null,
        connectedAt: null,
      },
    });

    res.json({ success: true, message: "Jira disconnected successfully" });
  } catch (error) {
    console.error("Jira disconnect error:", error);
    res.status(500).json({ error: "Failed to disconnect Jira" });
  }
});

// @route   GET /api/integrations/jira/projects
// @desc    Get Jira projects
// @access  Private
router.get("/jira/projects", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const jira = user.integrations?.jira;

    if (!jira?.accessToken || !jira?.cloudId) {
      return res.status(401).json({ error: "Jira not connected" });
    }

    const response = await axios.get(
      `https://api.atlassian.com/ex/jira/${jira.cloudId}/rest/api/3/project/search`,
      {
        headers: {
          Authorization: `Bearer ${jira.accessToken}`,
          Accept: "application/json",
        },
      },
    );

    const projects = response.data.values.map((project) => ({
      id: project.id,
      key: project.key,
      name: project.name,
      avatarUrl: project.avatarUrls?.["48x48"],
    }));

    res.json({ projects });
  } catch (error) {
    console.error("Get projects error:", error.response?.data || error);

    if (error.response?.status === 401) {
      // Try to refresh token
      const user = await User.findById(req.user.id);
      const refreshed = await refreshJiraToken(user);
      if (refreshed) {
        // Retry the request
        return router.handle(req, res);
      }
      return res.status(401).json({ error: "Jira session expired" });
    }

    res.status(500).json({ error: "Failed to fetch projects" });
  }
});

// @route   GET /api/integrations/jira/projects/:projectKey/issue-types
// @desc    Get issue types for a project
// @access  Private
router.get("/jira/projects/:projectKey/issue-types", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const jira = user.integrations?.jira;

    if (!jira?.accessToken || !jira?.cloudId) {
      return res.status(401).json({ error: "Jira not connected" });
    }

    const response = await axios.get(
      `https://api.atlassian.com/ex/jira/${jira.cloudId}/rest/api/3/project/${req.params.projectKey}`,
      {
        headers: {
          Authorization: `Bearer ${jira.accessToken}`,
          Accept: "application/json",
        },
      },
    );

    const issueTypes = response.data.issueTypes
      .filter((type) => !type.subtask)
      .map((type) => ({
        id: type.id,
        name: type.name,
        description: type.description,
        iconUrl: type.iconUrl,
      }));

    res.json({ issueTypes });
  } catch (error) {
    console.error("Get issue types error:", error.response?.data || error);
    res.status(500).json({ error: "Failed to fetch issue types" });
  }
});

// @route   POST /api/integrations/jira/issues
// @desc    Create a Jira issue from diagram node
// @access  Private
router.post("/jira/issues", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const jira = user.integrations?.jira;

    if (!jira?.accessToken || !jira?.cloudId) {
      return res.status(401).json({ error: "Jira not connected" });
    }

    const { projectKey, issueType, summary, description, nodeData } = req.body;

    if (!projectKey || !issueType || !summary) {
      return res.status(400).json({
        error: "Missing required fields: projectKey, issueType, summary",
      });
    }

    // Build description with node data if provided
    let fullDescription = description || "";
    if (nodeData) {
      fullDescription += `\n\n---\n*Created from ArchiFlow Diagram*\n`;
      fullDescription += `- **Node Type**: ${nodeData.type || "Unknown"}\n`;
      fullDescription += `- **Node Label**: ${nodeData.label || "Untitled"}\n`;
      if (nodeData.description) {
        fullDescription += `- **Details**: ${nodeData.description}\n`;
      }
    }

    const response = await axios.post(
      `https://api.atlassian.com/ex/jira/${jira.cloudId}/rest/api/3/issue`,
      {
        fields: {
          project: { key: projectKey },
          issuetype: { id: issueType },
          summary,
          description: {
            type: "doc",
            version: 1,
            content: [
              {
                type: "paragraph",
                content: [
                  {
                    type: "text",
                    text: fullDescription,
                  },
                ],
              },
            ],
          },
        },
      },
      {
        headers: {
          Authorization: `Bearer ${jira.accessToken}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      },
    );

    const issue = response.data;

    res.json({
      success: true,
      issue: {
        id: issue.id,
        key: issue.key,
        url: `${jira.siteUrl}/browse/${issue.key}`,
      },
    });
  } catch (error) {
    console.error("Create issue error:", error.response?.data || error);
    res.status(500).json({
      error: "Failed to create Jira issue",
      details: error.response?.data?.errors,
    });
  }
});

// @route   GET /api/integrations/jira/search
// @desc    Search Jira issues
// @access  Private
router.get("/jira/search", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const jira = user.integrations?.jira;

    if (!jira?.accessToken || !jira?.cloudId) {
      return res.status(401).json({ error: "Jira not connected" });
    }

    const { query, projectKey, maxResults = 20 } = req.query;

    let jql = "";
    if (projectKey) {
      jql = `project = "${projectKey}"`;
    }
    if (query) {
      jql += jql ? ` AND text ~ "${query}"` : `text ~ "${query}"`;
    }
    jql += " ORDER BY updated DESC";

    const response = await axios.get(
      `https://api.atlassian.com/ex/jira/${jira.cloudId}/rest/api/3/search`,
      {
        params: {
          jql,
          maxResults,
          fields: "summary,status,issuetype,priority,assignee",
        },
        headers: {
          Authorization: `Bearer ${jira.accessToken}`,
          Accept: "application/json",
        },
      },
    );

    const issues = response.data.issues.map((issue) => ({
      id: issue.id,
      key: issue.key,
      summary: issue.fields.summary,
      status: issue.fields.status?.name,
      statusColor: issue.fields.status?.statusCategory?.colorName,
      issueType: issue.fields.issuetype?.name,
      issueTypeIcon: issue.fields.issuetype?.iconUrl,
      priority: issue.fields.priority?.name,
      assignee: issue.fields.assignee?.displayName,
      url: `${jira.siteUrl}/browse/${issue.key}`,
    }));

    res.json({ issues, total: response.data.total });
  } catch (error) {
    console.error("Search issues error:", error.response?.data || error);
    res.status(500).json({ error: "Failed to search issues" });
  }
});

// Helper function to refresh Jira token
async function refreshJiraToken(user) {
  try {
    const jira = user.integrations?.jira;
    if (!jira?.refreshToken) return false;

    const response = await axios.post(
      "https://auth.atlassian.com/oauth/token",
      {
        grant_type: "refresh_token",
        client_id: JIRA_CLIENT_ID,
        client_secret: JIRA_CLIENT_SECRET,
        refresh_token: jira.refreshToken,
      },
      {
        headers: { "Content-Type": "application/json" },
      },
    );

    await User.findByIdAndUpdate(user._id, {
      "integrations.jira.accessToken": response.data.access_token,
      "integrations.jira.refreshToken":
        response.data.refresh_token || jira.refreshToken,
    });

    return true;
  } catch (error) {
    console.error("Token refresh error:", error.response?.data || error);
    return false;
  }
}

// ============================================
// GITHUB INTEGRATION
// ============================================

// GitHub OAuth Configuration
const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
const GITHUB_REDIRECT_URI =
  process.env.GITHUB_REDIRECT_URI ||
  "http://localhost:5000/api/integrations/github/callback";

const GITHUB_SCOPES = ["repo", "user:email"].join(" ");

// @route   GET /api/integrations/github/status
// @desc    Check GitHub connection status
// @access  Private
router.get("/github/status", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const githubIntegration = user.integrations?.github;

    if (!githubIntegration?.accessToken) {
      return res.json({
        connected: false,
        message: "GitHub is not connected",
      });
    }

    // Verify the token is still valid
    try {
      const response = await axios.get("https://api.github.com/user", {
        headers: {
          Authorization: `Bearer ${githubIntegration.accessToken}`,
          Accept: "application/vnd.github.v3+json",
        },
      });

      return res.json({
        connected: true,
        username: response.data.login,
        avatarUrl: response.data.avatar_url,
        connectedAt: githubIntegration.connectedAt,
      });
    } catch (error) {
      return res.json({
        connected: false,
        message: "GitHub session expired. Please reconnect.",
      });
    }
  } catch (error) {
    console.error("GitHub status error:", error);
    res.status(500).json({ error: "Failed to check GitHub status" });
  }
});

// @route   GET /api/integrations/github/auth-url
// @desc    Get GitHub OAuth authorization URL
// @access  Private
router.get("/github/auth-url", auth, async (req, res) => {
  try {
    if (!GITHUB_CLIENT_ID) {
      return res.status(500).json({
        error:
          "GitHub integration not configured. Please set GITHUB_CLIENT_ID.",
      });
    }

    const state = Buffer.from(JSON.stringify({ userId: req.user.id })).toString(
      "base64",
    );

    const authUrl =
      `https://github.com/login/oauth/authorize?` +
      `client_id=${GITHUB_CLIENT_ID}&` +
      `redirect_uri=${encodeURIComponent(GITHUB_REDIRECT_URI)}&` +
      `scope=${encodeURIComponent(GITHUB_SCOPES)}&` +
      `state=${state}`;

    res.json({ authUrl });
  } catch (error) {
    console.error("GitHub auth URL error:", error);
    res.status(500).json({ error: "Failed to generate auth URL" });
  }
});

// @route   GET /api/integrations/github/callback
// @desc    Handle GitHub OAuth callback
// @access  Public (but validated via state)
router.get("/github/callback", async (req, res) => {
  try {
    const { code, state, error: authError } = req.query;

    if (authError) {
      return res.redirect(
        `${process.env.FRONTEND_URL || "http://localhost:5173"}/integrations?error=${authError}`,
      );
    }

    if (!code || !state) {
      return res.redirect(
        `${process.env.FRONTEND_URL || "http://localhost:5173"}/integrations?error=missing_params`,
      );
    }

    // Decode state to get userId
    const stateData = JSON.parse(Buffer.from(state, "base64").toString());
    const userId = stateData.userId;

    // Exchange code for access token
    const tokenResponse = await axios.post(
      "https://github.com/login/oauth/access_token",
      {
        client_id: GITHUB_CLIENT_ID,
        client_secret: GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: GITHUB_REDIRECT_URI,
      },
      {
        headers: { Accept: "application/json" },
      },
    );

    const { access_token } = tokenResponse.data;

    if (!access_token) {
      return res.redirect(
        `${process.env.FRONTEND_URL || "http://localhost:5173"}/integrations?error=no_token`,
      );
    }

    // Get user info
    const userResponse = await axios.get("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${access_token}`,
        Accept: "application/vnd.github.v3+json",
      },
    });

    // Update user with GitHub integration data
    await User.findByIdAndUpdate(userId, {
      "integrations.github": {
        accessToken: access_token,
        username: userResponse.data.login,
        connectedAt: new Date(),
      },
    });

    // Redirect to frontend with success
    res.redirect(
      `${process.env.FRONTEND_URL || "http://localhost:5173"}/integrations?github=connected`,
    );
  } catch (error) {
    console.error("GitHub callback error:", error.response?.data || error);
    res.redirect(
      `${process.env.FRONTEND_URL || "http://localhost:5173"}/integrations?error=callback_failed`,
    );
  }
});

// @route   POST /api/integrations/github/disconnect
// @desc    Disconnect GitHub integration
// @access  Private
router.post("/github/disconnect", auth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, {
      "integrations.github": {
        accessToken: null,
        username: null,
        connectedAt: null,
      },
    });

    res.json({ success: true, message: "GitHub disconnected successfully" });
  } catch (error) {
    console.error("GitHub disconnect error:", error);
    res.status(500).json({ error: "Failed to disconnect GitHub" });
  }
});

// @route   GET /api/integrations/github/repos
// @desc    Get user's GitHub repositories
// @access  Private
router.get("/github/repos", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const github = user.integrations?.github;

    if (!github?.accessToken) {
      return res.status(401).json({ error: "GitHub not connected" });
    }

    const response = await axios.get(
      "https://api.github.com/user/repos?sort=updated&per_page=30",
      {
        headers: {
          Authorization: `Bearer ${github.accessToken}`,
          Accept: "application/vnd.github.v3+json",
        },
      },
    );

    const repos = response.data.map((repo) => ({
      id: repo.id,
      name: repo.name,
      fullName: repo.full_name,
      description: repo.description,
      private: repo.private,
      url: repo.html_url,
      defaultBranch: repo.default_branch,
      updatedAt: repo.updated_at,
    }));

    res.json({ repos });
  } catch (error) {
    console.error("Get repos error:", error.response?.data || error);
    res.status(500).json({ error: "Failed to fetch repositories" });
  }
});

// @route   GET /api/integrations/github/user
// @desc    Get GitHub user info
// @access  Private
router.get("/github/user", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const github = user.integrations?.github;

    if (!github?.accessToken) {
      return res.status(401).json({ error: "GitHub not connected" });
    }

    const response = await axios.get("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${github.accessToken}`,
        Accept: "application/vnd.github.v3+json",
      },
    });

    res.json({
      login: response.data.login,
      name: response.data.name,
      avatarUrl: response.data.avatar_url,
      bio: response.data.bio,
      publicRepos: response.data.public_repos,
      profileUrl: response.data.html_url,
    });
  } catch (error) {
    console.error("Get GitHub user error:", error.response?.data || error);
    res.status(500).json({ error: "Failed to fetch user info" });
  }
});

// @route   GET /api/integrations/github/repos/:owner/:repo/branches
// @desc    Get branches of a repository
// @access  Private
router.get("/github/repos/:owner/:repo/branches", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const github = user.integrations?.github;

    if (!github?.accessToken) {
      return res.status(401).json({ error: "GitHub not connected" });
    }

    const { owner, repo } = req.params;

    const response = await axios.get(
      `https://api.github.com/repos/${owner}/${repo}/branches?per_page=50`,
      {
        headers: {
          Authorization: `Bearer ${github.accessToken}`,
          Accept: "application/vnd.github.v3+json",
        },
      },
    );

    const branches = response.data.map((b) => ({
      name: b.name,
      protected: b.protected,
    }));

    res.json({ branches });
  } catch (error) {
    console.error("Get branches error:", error.response?.data || error);
    res.status(500).json({ error: "Failed to fetch branches" });
  }
});

// @route   POST /api/integrations/github/push
// @desc    Push diagram data to a GitHub repository
// @access  Private
router.post("/github/push", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const github = user.integrations?.github;

    if (!github?.accessToken) {
      return res.status(401).json({ error: "GitHub not connected" });
    }

    const { owner, repo, branch, path, content, commitMessage } = req.body;

    if (!owner || !repo || !path || !content) {
      return res.status(400).json({
        error: "Missing required fields: owner, repo, path, content",
      });
    }

    const headers = {
      Authorization: `Bearer ${github.accessToken}`,
      Accept: "application/vnd.github.v3+json",
    };

    // Check if file already exists to get the SHA (needed for updates)
    let existingSha = null;
    try {
      const existing = await axios.get(
        `https://api.github.com/repos/${owner}/${repo}/contents/${path}`,
        {
          headers,
          params: branch ? { ref: branch } : {},
        },
      );
      existingSha = existing.data.sha;
    } catch (err) {
      // File doesn't exist yet — that's fine, we'll create it
    }

    // Encode content to base64
    const contentBase64 = Buffer.from(content, "utf-8").toString("base64");

    // Create or update file
    const payload = {
      message: commitMessage || `Update ${path} from ArchiFlow`,
      content: contentBase64,
      branch: branch || undefined,
    };

    if (existingSha) {
      payload.sha = existingSha;
    }

    const response = await axios.put(
      `https://api.github.com/repos/${owner}/${repo}/contents/${path}`,
      payload,
      { headers },
    );

    const fileData = response.data;

    res.json({
      success: true,
      file: {
        path: fileData.content?.path,
        sha: fileData.content?.sha,
        url: fileData.content?.html_url,
        commitSha: fileData.commit?.sha,
        commitUrl: fileData.commit?.html_url,
      },
    });
  } catch (error) {
    console.error("GitHub push error:", error.response?.data || error);
    res.status(500).json({
      error: "Failed to push to GitHub",
      details: error.response?.data?.message,
    });
  }
});

module.exports = router;
