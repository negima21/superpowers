import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

type TabId = 'repos' | 'prs' | 'issues' | 'commits' | 'search';

interface WorkspaceState {
  owner: string;
  repo: string;
  tab: TabId;
  query: string;
  prState: 'open' | 'closed' | 'all';
  issueState: 'open' | 'closed' | 'all';
  loading: boolean;
  error: string | null;
  lastTool: string | null;
  repos: any[];
  prs: any[];
  selectedPr: any | null;
  prFiles: any[];
  prReviews: any[];
  issues: any[];
  selectedIssue: any | null;
  commits: any[];
  searchResults: any[];
  filePreview: { path: string; content: string } | null;
  rawFallback: any | null;
}

const state: WorkspaceState = {
  owner: '',
  repo: '',
  tab: 'repos',
  query: '',
  prState: 'open',
  issueState: 'open',
  loading: false,
  error: null,
  lastTool: null,
  repos: [],
  prs: [],
  selectedPr: null,
  prFiles: [],
  prReviews: [],
  issues: [],
  selectedIssue: null,
  commits: [],
  searchResults: [],
  filePreview: null,
  rawFallback: null,
};

const app = new App({ name: 'GitHub Workspace', version: '1.0.0' }, {});

function injectStyles(): void {
  const style = document.createElement('style');
  style.textContent = `
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--color-background-primary, #0d1117);
      color: var(--color-text-primary, #e6edf3);
      font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
      font-size: 13px;
      line-height: 1.45;
    }
    .shell {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
      max-width: 100%;
    }
    .topbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      background: var(--color-background-secondary, #161b22);
      border-bottom: 1px solid var(--color-border-primary, #30363d);
    }
    .brand {
      font-weight: 600;
      font-size: 13px;
      margin-right: 4px;
      color: var(--color-text-primary, #e6edf3);
    }
    .repo-inputs {
      display: flex;
      align-items: center;
      gap: 4px;
      flex: 1 1 220px;
    }
    input, select {
      background: var(--color-background-primary, #0d1117);
      color: var(--color-text-primary, #e6edf3);
      border: 1px solid var(--color-border-primary, #30363d);
      border-radius: 6px;
      padding: 5px 8px;
      font-size: 12px;
      outline: none;
    }
    input:focus, select:focus {
      border-color: var(--color-ring-primary, #58a6ff);
    }
    .repo-inputs input {
      width: 110px;
      min-width: 70px;
    }
    button {
      background: var(--color-background-tertiary, #21262d);
      color: var(--color-text-primary, #e6edf3);
      border: 1px solid var(--color-border-primary, #30363d);
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
    }
    button:hover:not(:disabled) {
      border-color: var(--color-text-secondary, #8b949e);
    }
    button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    button.primary {
      background: var(--color-background-info, #1f6feb);
      color: var(--color-text-inverse, #ffffff);
      border-color: transparent;
    }
    .tabs {
      display: flex;
      gap: 2px;
      padding: 6px 12px 0;
      background: var(--color-background-secondary, #161b22);
      border-bottom: 1px solid var(--color-border-primary, #30363d);
      overflow-x: auto;
    }
    .tab {
      background: transparent;
      border: none;
      border-bottom: 2px solid transparent;
      border-radius: 0;
      padding: 6px 10px;
      color: var(--color-text-secondary, #8b949e);
      white-space: nowrap;
    }
    .tab.active {
      color: var(--color-text-primary, #e6edf3);
      border-bottom-color: var(--color-ring-primary, #58a6ff);
      font-weight: 600;
    }
    .content {
      padding: 12px;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }
    .toolbar input.grow {
      flex: 1 1 180px;
    }
    .banner {
      padding: 8px 10px;
      border-radius: 6px;
      font-size: 12px;
      border: 1px solid var(--color-border-primary, #30363d);
      background: var(--color-background-secondary, #161b22);
    }
    .banner.error {
      border-color: var(--color-border-danger, #f85149);
      color: var(--color-text-danger, #f85149);
    }
    .banner.info {
      border-color: var(--color-border-info, #58a6ff);
      color: var(--color-text-info, #58a6ff);
    }
    .list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .card {
      padding: 10px 12px;
      border-radius: 6px;
      border: 1px solid var(--color-border-primary, #30363d);
      background: var(--color-background-secondary, #161b22);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .card.clickable {
      cursor: pointer;
    }
    .card.clickable:hover {
      border-color: var(--color-ring-primary, #58a6ff);
    }
    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .card-title {
      font-weight: 600;
      color: var(--color-text-primary, #e6edf3);
      word-break: break-word;
    }
    .meta {
      font-size: 11px;
      color: var(--color-text-secondary, #8b949e);
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .badge {
      display: inline-block;
      padding: 1px 7px;
      border-radius: 10px;
      font-size: 11px;
      font-weight: 500;
      border: 1px solid var(--color-border-primary, #30363d);
      background: var(--color-background-tertiary, #21262d);
    }
    .badge.open { color: var(--color-text-success, #3fb950); border-color: var(--color-border-success, #238636); }
    .badge.closed { color: var(--color-text-danger, #f85149); border-color: var(--color-border-danger, #da3633); }
    .badge.merged { color: var(--color-text-info, #a371f7); border-color: var(--color-border-info, #8957e5); }
    pre {
      margin: 0;
      padding: 10px;
      border-radius: 6px;
      background: var(--color-background-primary, #0d1117);
      border: 1px solid var(--color-border-primary, #30363d);
      overflow-x: auto;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11.5px;
      line-height: 1.45;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .empty {
      text-align: center;
      padding: 24px 12px;
      color: var(--color-text-secondary, #8b949e);
    }
    .detail-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 4px;
    }
    .section-label {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--color-text-secondary, #8b949e);
      margin-top: 6px;
    }
  `;
  document.head.appendChild(style);
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeArray(data: any, keys: string[] = ['items', 'results', 'files', 'reviews', 'commits', 'pulls', 'issues']): any[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    for (const key of keys) {
      if (Array.isArray(data[key])) return data[key];
    }
  }
  return [];
}

async function callUpstream(tool: string, args: Record<string, unknown>): Promise<any> {
  state.loading = true;
  state.error = null;
  state.lastTool = tool;
  render();
  try {
    const res = await app.callServerTool({
      name: 'app_invoke_upstream',
      arguments: { tool, arguments: args },
    });
    const sc = (res as any).structuredContent;
    if (res.isError || sc?.isError) {
      const msg =
        sc?.data?.text ||
        (Array.isArray(res.content) ? res.content.map((c: any) => c.text).join('\n') : '') ||
        `Tool ${tool} failed`;
      state.error = msg;
      return null;
    }
    return sc?.data ?? null;
  } catch (err: any) {
    state.error = err?.message || String(err);
    return null;
  } finally {
    state.loading = false;
    render();
  }
}

async function searchRepos(query: string): Promise<void> {
  const q = query.trim() || 'stars:>100';
  state.query = q;
  const data = await callUpstream('search_repositories', { query: q, per_page: 20 });
  if (data) {
    state.repos = normalizeArray(data);
    render();
  }
}

async function loadPrs(): Promise<void> {
  if (!state.owner || !state.repo) return;
  state.selectedPr = null;
  state.prFiles = [];
  state.prReviews = [];
  const data = await callUpstream('list_pull_requests', {
    owner: state.owner,
    repo: state.repo,
    state: state.prState,
    per_page: 20,
  });
  if (data) {
    state.prs = normalizeArray(data);
    render();
  }
}

async function openPrDetail(pullNumber: number): Promise<void> {
  if (!state.owner || !state.repo) return;
  const [pr, files, reviews] = await Promise.all([
    callUpstream('get_pull_request', { owner: state.owner, repo: state.repo, pull_number: pullNumber }),
    callUpstream('get_pull_request_files', { owner: state.owner, repo: state.repo, pull_number: pullNumber }),
    callUpstream('get_pull_request_reviews', { owner: state.owner, repo: state.repo, pull_number: pullNumber }),
  ]);
  if (pr) state.selectedPr = pr;
  if (files) state.prFiles = normalizeArray(files);
  if (reviews) state.prReviews = normalizeArray(reviews);
  render();
}

async function loadIssues(): Promise<void> {
  if (!state.owner || !state.repo) return;
  state.selectedIssue = null;
  const data = await callUpstream('list_issues', {
    owner: state.owner,
    repo: state.repo,
    state: state.issueState,
    per_page: 20,
  });
  if (data) {
    state.issues = normalizeArray(data);
    render();
  }
}

async function openIssueDetail(issueNumber: number): Promise<void> {
  if (!state.owner || !state.repo) return;
  const issue = await callUpstream('get_issue', {
    owner: state.owner,
    repo: state.repo,
    issue_number: issueNumber,
  });
  if (issue) {
    state.selectedIssue = issue;
    render();
  }
}

async function loadCommits(): Promise<void> {
  if (!state.owner || !state.repo) return;
  const data = await callUpstream('list_commits', {
    owner: state.owner,
    repo: state.repo,
    per_page: 20,
  });
  if (data) {
    state.commits = normalizeArray(data);
    render();
  }
}

async function runCodeSearch(query: string): Promise<void> {
  const q = query.trim();
  if (!q) return;
  state.query = q;
  state.filePreview = null;
  const scoped = state.owner && state.repo && !q.includes('repo:') ? `${q} repo:${state.owner}/${state.repo}` : q;
  const data = await callUpstream('search_code', { q: scoped, per_page: 20 });
  if (data) {
    state.searchResults = normalizeArray(data);
    render();
  }
}

async function openRepoFile(owner: string, repo: string, filePath: string): Promise<void> {
  const data = await callUpstream('get_file_contents', { owner, repo, path: filePath });
  if (data) {
    const content =
      typeof data === 'string'
        ? data
        : typeof data.content === 'string'
          ? data.content
          : typeof data.text === 'string'
            ? data.text
            : JSON.stringify(data, null, 2);
    state.filePreview = { path: `${owner}/${repo}:${filePath}`, content };
    render();
  }
}

async function attachContextToChat(): Promise<void> {
  const caps = app.getHostCapabilities();
  if (!caps?.updateModelContext) return;
  const lines: string[] = [];
  if (state.owner && state.repo) lines.push(`Repository: ${state.owner}/${state.repo}`);
  if (state.selectedPr) {
    lines.push(`Pull Request #${state.selectedPr.number}: ${state.selectedPr.title}`);
    if (state.prFiles.length > 0) {
      lines.push(`Changed files (${state.prFiles.length}): ${state.prFiles.map((f) => f.filename).slice(0, 15).join(', ')}`);
    }
  } else if (state.selectedIssue) {
    lines.push(`Issue #${state.selectedIssue.number}: ${state.selectedIssue.title}`);
  } else if (state.filePreview) {
    lines.push(`File ${state.filePreview.path}:\n${state.filePreview.content.slice(0, 2000)}`);
  } else {
    lines.push(`GitHub Workspace tab=${state.tab} query=${state.query || '(none)'}`);
  }

  await app.updateModelContext({
    content: [{ type: 'text', text: lines.join('\n') }],
  });
}

async function sendToChat(text: string): Promise<void> {
  const caps = app.getHostCapabilities();
  if (!caps?.message) return;
  await app.sendMessage({
    role: 'user',
    content: [{ type: 'text', text }],
  });
}

async function openExternalUrl(url: string): Promise<void> {
  const caps = app.getHostCapabilities();
  if (!caps?.openLinks || !url) return;
  await app.openLink({ url });
}

function applyToolPayload(sc: any): void {
  if (!sc || typeof sc !== 'object') return;
  state.error = sc.isError ? (sc.data?.text || 'Tool returned an error') : null;

  if (sc.kind === 'workspace') {
    if (sc.owner) state.owner = sc.owner;
    if (sc.repo) state.repo = sc.repo;
    if (sc.tab) state.tab = sc.tab;
    if (sc.query) state.query = sc.query;
    render();
    if (state.owner && state.repo) {
      if (typeof sc.pull_number === 'number') {
        state.tab = 'prs';
        void openPrDetail(sc.pull_number);
      } else if (typeof sc.issue_number === 'number') {
        state.tab = 'issues';
        void openIssueDetail(sc.issue_number);
      } else if (state.tab === 'prs') {
        void loadPrs();
      } else if (state.tab === 'issues') {
        void loadIssues();
      } else if (state.tab === 'commits') {
        void loadCommits();
      }
    }
    return;
  }

  const tool = sc.tool as string | undefined;
  const args = (sc.arguments ?? {}) as Record<string, any>;
  const data = sc.data;
  state.lastTool = tool ?? null;

  if (typeof args.owner === 'string' && args.owner) state.owner = args.owner;
  if (typeof args.repo === 'string' && args.repo) state.repo = args.repo;

  switch (tool) {
    case 'search_repositories':
      state.tab = 'repos';
      state.repos = normalizeArray(data);
      break;
    case 'list_pull_requests':
      state.tab = 'prs';
      state.selectedPr = null;
      state.prs = normalizeArray(data);
      break;
    case 'get_pull_request':
      state.tab = 'prs';
      state.selectedPr = data;
      break;
    case 'get_pull_request_files':
      state.tab = 'prs';
      state.prFiles = normalizeArray(data);
      break;
    case 'get_pull_request_reviews':
      state.tab = 'prs';
      state.prReviews = normalizeArray(data);
      break;
    case 'list_issues':
    case 'search_issues':
      state.tab = 'issues';
      state.selectedIssue = null;
      state.issues = normalizeArray(data);
      break;
    case 'get_issue':
      state.tab = 'issues';
      state.selectedIssue = data;
      break;
    case 'list_commits':
      state.tab = 'commits';
      state.commits = normalizeArray(data);
      break;
    case 'search_code':
      state.tab = 'search';
      state.searchResults = normalizeArray(data);
      break;
    case 'get_file_contents':
      state.tab = 'search';
      state.filePreview = {
        path: `${args.owner ?? ''}/${args.repo ?? ''}:${args.path ?? ''}`,
        content: typeof data === 'string' ? data : JSON.stringify(data, null, 2),
      };
      break;
    default:
      state.rawFallback = data;
      break;
  }
  render();
}

function render(): void {
  const root = document.getElementById('root');
  if (!root) return;

  const caps = app.getHostCapabilities();
  const canAttach = Boolean(caps?.updateModelContext);
  const canSend = Boolean(caps?.message);
  const canOpen = Boolean(caps?.openLinks);

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: 'repos', label: 'Repositories' },
    { id: 'prs', label: 'Pull Requests' },
    { id: 'issues', label: 'Issues' },
    { id: 'commits', label: 'Commits' },
    { id: 'search', label: 'Code Search' },
  ];

  root.innerHTML = `
    <div class="shell">
      <div class="topbar">
        <span class="brand">GitHub</span>
        <div class="repo-inputs">
          <input id="inp-owner" placeholder="owner" value="${esc(state.owner)}" />
          <span>/</span>
          <input id="inp-repo" placeholder="repo" value="${esc(state.repo)}" />
          <button id="btn-load-repo" class="primary">Load</button>
        </div>
        ${canAttach ? `<button id="btn-attach">Attach to Chat</button>` : ''}
      </div>
      <div class="tabs">
        ${tabs
          .map(
            (t) =>
              `<button class="tab ${state.tab === t.id ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`,
          )
          .join('')}
      </div>
      <div class="content">
        ${state.loading ? `<div class="banner info">Loading${state.lastTool ? ` (${esc(state.lastTool)})` : ''}...</div>` : ''}
        ${state.error ? `<div class="banner error">${esc(state.error)}</div>` : ''}
        ${renderTabBody(canSend, canOpen)}
      </div>
    </div>
  `;

  bindEvents();
}

function renderTabBody(canSend: boolean, canOpen: boolean): string {
  if (state.tab === 'repos') {
    return `
      <div class="toolbar">
        <input id="inp-repo-search" class="grow" placeholder="Search GitHub repositories (e.g. mcp typescript)..." value="${esc(state.query)}" />
        <button id="btn-repo-search" class="primary">Search</button>
      </div>
      ${
        state.repos.length === 0
          ? `<div class="empty">Search repositories or enter owner/repo above to browse PRs, issues, and commits.</div>`
          : `<div class="list">${state.repos
              .map((r) => {
                const fullName = r.full_name || `${r.owner?.login ?? ''}/${r.name ?? ''}`;
                return `
                  <div class="card clickable" data-select-repo="${esc(fullName)}">
                    <div class="card-header">
                      <span class="card-title">${esc(fullName)}</span>
                      <span class="badge">★ ${esc(r.stargazers_count ?? 0)}</span>
                    </div>
                    ${r.description ? `<div class="meta">${esc(r.description)}</div>` : ''}
                    <div class="meta">
                      ${r.language ? `<span>${esc(r.language)}</span>` : ''}
                      ${r.open_issues_count != null ? `<span>${esc(r.open_issues_count)} open issues</span>` : ''}
                    </div>
                  </div>
                `;
              })
              .join('')}</div>`
      }
    `;
  }

  if (state.tab === 'prs') {
    if (state.selectedPr) {
      const pr = state.selectedPr;
      const badgeClass = pr.merged ? 'merged' : pr.state === 'closed' ? 'closed' : 'open';
      return `
        <div class="toolbar">
          <button id="btn-pr-back">← Back to PRs</button>
          <span class="badge ${badgeClass}">${esc(pr.merged ? 'merged' : pr.state || 'open')}</span>
          ${canSend ? `<button id="btn-pr-chat">Review in Chat</button>` : ''}
          ${canOpen && pr.html_url ? `<button data-open-url="${esc(pr.html_url)}">Open on GitHub</button>` : ''}
        </div>
        <div class="card">
          <div class="card-title">#${esc(pr.number)} ${esc(pr.title)}</div>
          <div class="meta">
            <span>by ${esc(pr.user?.login ?? 'unknown')}</span>
            ${pr.head?.ref && pr.base?.ref ? `<span>${esc(pr.head.ref)} → ${esc(pr.base.ref)}</span>` : ''}
            ${pr.changed_files != null ? `<span>${esc(pr.changed_files)} files</span>` : ''}
          </div>
          ${pr.body ? `<pre>${esc(pr.body)}</pre>` : ''}
        </div>
        <div class="section-label">Reviews (${state.prReviews.length})</div>
        ${
          state.prReviews.length === 0
            ? `<div class="meta">No reviews yet.</div>`
            : `<div class="list">${state.prReviews
                .map(
                  (rv) => `
                  <div class="card">
                    <div class="card-header">
                      <span class="card-title">${esc(rv.user?.login ?? 'reviewer')}</span>
                      <span class="badge">${esc(rv.state ?? 'COMMENTED')}</span>
                    </div>
                    ${rv.body ? `<div>${esc(rv.body)}</div>` : ''}
                  </div>
                `,
                )
                .join('')}</div>`
        }
        <div class="section-label">Changed Files (${state.prFiles.length})</div>
        <div class="list">
          ${state.prFiles
            .map(
              (f) => `
              <div class="card">
                <div class="card-header">
                  <span class="card-title">${esc(f.filename)}</span>
                  <span class="badge">${esc(f.status ?? 'modified')} (+${esc(f.additions ?? 0)} / -${esc(f.deletions ?? 0)})</span>
                </div>
                ${f.patch ? `<pre>${esc(f.patch)}</pre>` : ''}
              </div>
            `,
            )
            .join('')}
        </div>
      `;
    }

    return `
      <div class="toolbar">
        <select id="sel-pr-state">
          <option value="open" ${state.prState === 'open' ? 'selected' : ''}>Open</option>
          <option value="closed" ${state.prState === 'closed' ? 'selected' : ''}>Closed</option>
          <option value="all" ${state.prState === 'all' ? 'selected' : ''}>All</option>
        </select>
        <button id="btn-refresh-prs" class="primary">Refresh PRs</button>
      </div>
      ${
        !state.owner || !state.repo
          ? `<div class="empty">Enter owner/repo above and click Load to view pull requests.</div>`
          : state.prs.length === 0
            ? `<div class="empty">No pull requests found.</div>`
            : `<div class="list">${state.prs
                .map(
                  (pr) => `
                  <div class="card clickable" data-open-pr="${esc(pr.number)}">
                    <div class="card-header">
                      <span class="card-title">#${esc(pr.number)} ${esc(pr.title)}</span>
                      <span class="badge ${pr.state === 'closed' ? 'closed' : 'open'}">${esc(pr.state ?? 'open')}</span>
                    </div>
                    <div class="meta">
                      <span>by ${esc(pr.user?.login ?? 'unknown')}</span>
                      ${pr.head?.ref ? `<span>branch: ${esc(pr.head.ref)}</span>` : ''}
                    </div>
                  </div>
                `,
                )
                .join('')}</div>`
      }
    `;
  }

  if (state.tab === 'issues') {
    if (state.selectedIssue) {
      const iss = state.selectedIssue;
      return `
        <div class="toolbar">
          <button id="btn-issue-back">← Back to Issues</button>
          <span class="badge ${iss.state === 'closed' ? 'closed' : 'open'}">${esc(iss.state ?? 'open')}</span>
          ${canSend ? `<button id="btn-issue-chat">Discuss in Chat</button>` : ''}
          ${canOpen && iss.html_url ? `<button data-open-url="${esc(iss.html_url)}">Open on GitHub</button>` : ''}
        </div>
        <div class="card">
          <div class="card-title">#${esc(iss.number)} ${esc(iss.title)}</div>
          <div class="meta">
            <span>by ${esc(iss.user?.login ?? 'unknown')}</span>
            <span>comments: ${esc(iss.comments ?? 0)}</span>
          </div>
          ${iss.body ? `<pre>${esc(iss.body)}</pre>` : ''}
        </div>
      `;
    }

    return `
      <div class="toolbar">
        <select id="sel-issue-state">
          <option value="open" ${state.issueState === 'open' ? 'selected' : ''}>Open</option>
          <option value="closed" ${state.issueState === 'closed' ? 'selected' : ''}>Closed</option>
          <option value="all" ${state.issueState === 'all' ? 'selected' : ''}>All</option>
        </select>
        <button id="btn-refresh-issues" class="primary">Refresh Issues</button>
      </div>
      ${
        !state.owner || !state.repo
          ? `<div class="empty">Enter owner/repo above and click Load to view issues.</div>`
          : state.issues.length === 0
            ? `<div class="empty">No issues found.</div>`
            : `<div class="list">${state.issues
                .map(
                  (iss) => `
                  <div class="card clickable" data-open-issue="${esc(iss.number)}">
                    <div class="card-header">
                      <span class="card-title">#${esc(iss.number)} ${esc(iss.title)}</span>
                      <span class="badge ${iss.state === 'closed' ? 'closed' : 'open'}">${esc(iss.state ?? 'open')}</span>
                    </div>
                    <div class="meta">
                      <span>by ${esc(iss.user?.login ?? 'unknown')}</span>
                      <span>comments: ${esc(iss.comments ?? 0)}</span>
                    </div>
                  </div>
                `,
                )
                .join('')}</div>`
      }
    `;
  }

  if (state.tab === 'commits') {
    return `
      <div class="toolbar">
        <button id="btn-refresh-commits" class="primary">Refresh Commits</button>
      </div>
      ${
        !state.owner || !state.repo
          ? `<div class="empty">Enter owner/repo above and click Load to view commits.</div>`
          : state.commits.length === 0
            ? `<div class="empty">No commits loaded.</div>`
            : `<div class="list">${state.commits
                .map((c) => {
                  const sha = String(c.sha ?? '').slice(0, 7);
                  const msg = c.commit?.message ?? c.message ?? '';
                  const author = c.commit?.author?.name ?? c.author?.login ?? 'unknown';
                  const date = c.commit?.author?.date ?? '';
                  return `
                    <div class="card">
                      <div class="card-header">
                        <span class="card-title">${esc(msg.split('\n')[0])}</span>
                        <span class="badge">${esc(sha)}</span>
                      </div>
                      <div class="meta">
                        <span>${esc(author)}</span>
                        ${date ? `<span>${esc(date)}</span>` : ''}
                      </div>
                    </div>
                  `;
                })
                .join('')}</div>`
      }
    `;
  }

  return `
    <div class="toolbar">
      <input id="inp-code-search" class="grow" placeholder="Search code (auto-scoped to owner/repo if set)..." value="${esc(state.query)}" />
      <button id="btn-code-search" class="primary">Search Code</button>
    </div>
    ${
      state.filePreview
        ? `
          <div class="card">
            <div class="card-header">
              <span class="card-title">${esc(state.filePreview.path)}</span>
              <button id="btn-close-file">Close File</button>
            </div>
            <pre>${esc(state.filePreview.content)}</pre>
          </div>
        `
        : ''
    }
    ${
      state.searchResults.length === 0
        ? `<div class="empty">Enter a code search query above.</div>`
        : `<div class="list">${state.searchResults
            .map((item) => {
              const repoFull = item.repository?.full_name || `${state.owner}/${state.repo}`;
              return `
                <div class="card clickable" data-open-file="${esc(repoFull)}|${esc(item.path ?? '')}">
                  <div class="card-header">
                    <span class="card-title">${esc(item.path ?? item.name ?? 'file')}</span>
                    <span class="badge">${esc(repoFull)}</span>
                  </div>
                  ${
                    canOpen && item.html_url
                      ? `<div class="detail-actions"><button data-open-url="${esc(item.html_url)}">Open on GitHub</button></div>`
                      : ''
                  }
                </div>
              `;
            })
            .join('')}</div>`
    }
    ${state.rawFallback ? `<pre>${esc(JSON.stringify(state.rawFallback, null, 2))}</pre>` : ''}
  `;
}

function syncRepoInputs(): void {
  const ownerEl = document.getElementById('inp-owner') as HTMLInputElement | null;
  const repoEl = document.getElementById('inp-repo') as HTMLInputElement | null;
  if (ownerEl) state.owner = ownerEl.value.trim();
  if (repoEl) state.repo = repoEl.value.trim();
}

function bindEvents(): void {
  document.getElementById('btn-load-repo')?.addEventListener('click', () => {
    syncRepoInputs();
    if (state.tab === 'repos') state.tab = 'prs';
    if (state.tab === 'prs') void loadPrs();
    else if (state.tab === 'issues') void loadIssues();
    else if (state.tab === 'commits') void loadCommits();
    else render();
  });

  document.getElementById('btn-attach')?.addEventListener('click', () => {
    void attachContextToChat();
  });

  document.querySelectorAll<HTMLElement>('[data-tab]').forEach((el) => {
    el.addEventListener('click', () => {
      syncRepoInputs();
      const next = el.dataset.tab as TabId;
      state.tab = next;
      render();
      if (state.owner && state.repo) {
        if (next === 'prs' && state.prs.length === 0) void loadPrs();
        if (next === 'issues' && state.issues.length === 0) void loadIssues();
        if (next === 'commits' && state.commits.length === 0) void loadCommits();
      }
    });
  });

  document.getElementById('btn-repo-search')?.addEventListener('click', () => {
    const inp = document.getElementById('inp-repo-search') as HTMLInputElement | null;
    void searchRepos(inp?.value ?? '');
  });

  document.querySelectorAll<HTMLElement>('[data-select-repo]').forEach((el) => {
    el.addEventListener('click', () => {
      const full = el.dataset.selectRepo || '';
      const [owner, repo] = full.split('/');
      if (owner && repo) {
        state.owner = owner;
        state.repo = repo;
        state.tab = 'prs';
        void loadPrs();
      }
    });
  });

  document.getElementById('sel-pr-state')?.addEventListener('change', (e) => {
    state.prState = (e.target as HTMLSelectElement).value as any;
    void loadPrs();
  });
  document.getElementById('btn-refresh-prs')?.addEventListener('click', () => void loadPrs());
  document.getElementById('btn-pr-back')?.addEventListener('click', () => {
    state.selectedPr = null;
    render();
  });
  document.getElementById('btn-pr-chat')?.addEventListener('click', () => {
    if (state.selectedPr) {
      void sendToChat(
        `Please review PR #${state.selectedPr.number} (${state.selectedPr.title}) in ${state.owner}/${state.repo}.`,
      );
    }
  });
  document.querySelectorAll<HTMLElement>('[data-open-pr]').forEach((el) => {
    el.addEventListener('click', () => {
      const num = Number(el.dataset.openPr);
      if (!Number.isNaN(num)) void openPrDetail(num);
    });
  });

  document.getElementById('sel-issue-state')?.addEventListener('change', (e) => {
    state.issueState = (e.target as HTMLSelectElement).value as any;
    void loadIssues();
  });
  document.getElementById('btn-refresh-issues')?.addEventListener('click', () => void loadIssues());
  document.getElementById('btn-issue-back')?.addEventListener('click', () => {
    state.selectedIssue = null;
    render();
  });
  document.getElementById('btn-issue-chat')?.addEventListener('click', () => {
    if (state.selectedIssue) {
      void sendToChat(
        `Let's discuss issue #${state.selectedIssue.number} (${state.selectedIssue.title}) in ${state.owner}/${state.repo}.`,
      );
    }
  });
  document.querySelectorAll<HTMLElement>('[data-open-issue]').forEach((el) => {
    el.addEventListener('click', () => {
      const num = Number(el.dataset.openIssue);
      if (!Number.isNaN(num)) void openIssueDetail(num);
    });
  });

  document.getElementById('btn-refresh-commits')?.addEventListener('click', () => void loadCommits());

  document.getElementById('btn-code-search')?.addEventListener('click', () => {
    const inp = document.getElementById('inp-code-search') as HTMLInputElement | null;
    void runCodeSearch(inp?.value ?? '');
  });
  document.getElementById('btn-close-file')?.addEventListener('click', () => {
    state.filePreview = null;
    render();
  });
  document.querySelectorAll<HTMLElement>('[data-open-file]').forEach((el) => {
    el.addEventListener('click', () => {
      const raw = el.dataset.openFile || '';
      const sep = raw.indexOf('|');
      if (sep > 0) {
        const repoFull = raw.slice(0, sep);
        const filePath = raw.slice(sep + 1);
        const [owner, repo] = repoFull.split('/');
        if (owner && repo && filePath) void openRepoFile(owner, repo, filePath);
      }
    });
  });

  document.querySelectorAll<HTMLElement>('[data-open-url]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const url = el.dataset.openUrl;
      if (url) void openExternalUrl(url);
    });
  });
}

async function boot(): Promise<void> {
  injectStyles();

  // Register handlers before connect() so no initial notification is missed.
  app.ontoolinput = ({ arguments: args }) => {
    if (args && typeof args === 'object') {
      const a = args as Record<string, any>;
      if (typeof a.owner === 'string' && a.owner) state.owner = a.owner;
      if (typeof a.repo === 'string' && a.repo) state.repo = a.repo;
    }
    state.loading = true;
    render();
  };

  app.ontoolresult = (result) => {
    state.loading = false;
    if ((result as any).structuredContent) {
      applyToolPayload((result as any).structuredContent);
    } else if (Array.isArray(result.content)) {
      const text = result.content.map((c: any) => c.text || '').join('\n').trim();
      try {
        state.rawFallback = JSON.parse(text);
      } catch {
        state.rawFallback = text;
      }
      render();
    } else {
      render();
    }
  };

  app.onhostcontextchanged = (ctx) => {
    if (ctx.theme) applyDocumentTheme(ctx.theme);
    if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  };

  render();
  await app.connect();

  const ctx = app.getHostContext();
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  render();
}

void boot();
