import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_URI = 'ui://github/app.html';
const APP_MIME_TYPE = 'text/html;profile=mcp-app';

const UPSTREAM_COMMAND =
  process.env.GITHUB_UPSTREAM_COMMAND || 'C:/Users/lolic/.local/bin/uv.exe';
const UPSTREAM_ARGS = [
  'run',
  '--with',
  'mcp<2',
  '--with',
  'mcp-github',
  'python',
  '-c',
  'import mcp_github; mcp_github.main()',
];

function resolveUiHtmlPath(): string {
  if (process.env.GITHUB_APP_HTML) {
    return process.env.GITHUB_APP_HTML;
  }
  return path.resolve(__dirname, 'ui', 'app.html');
}

function loadUiHtml(): string {
  const htmlPath = resolveUiHtmlPath();
  return fs.readFileSync(htmlPath, 'utf8');
}

function buildUpstreamEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (typeof v === 'string') {
      env[k] = v;
    }
  }
  if (process.env.GITHUB_TOKEN) {
    env.GITHUB_TOKEN = process.env.GITHUB_TOKEN;
  }
  return env;
}

let upstreamClient: Client | null = null;
let upstreamConnecting: Promise<Client> | null = null;

async function getUpstreamClient(): Promise<Client> {
  if (upstreamClient) {
    return upstreamClient;
  }
  if (upstreamConnecting) {
    return upstreamConnecting;
  }

  upstreamConnecting = (async () => {
    const client = new Client(
      { name: 'github-mcp-app-proxy-client', version: '1.0.0' },
      { capabilities: {} },
    );
    const transport = new StdioClientTransport({
      command: UPSTREAM_COMMAND,
      args: UPSTREAM_ARGS,
      env: buildUpstreamEnv(),
      stderr: 'pipe',
    });

    if (transport.stderr) {
      transport.stderr.on('data', (chunk: Buffer) => {
        const msg = chunk.toString('utf8').trim();
        if (msg) {
          console.error(`[github-upstream] ${msg}`);
        }
      });
    }

    transport.onclose = () => {
      upstreamClient = null;
      upstreamConnecting = null;
    };

    await client.connect(transport);
    upstreamClient = client;
    return client;
  })();

  try {
    return await upstreamConnecting;
  } catch (err) {
    upstreamConnecting = null;
    throw err;
  }
}

type ContentBlock = { type: string; text?: string; [key: string]: unknown };

function parseUpstreamContent(content: unknown): unknown {
  if (!Array.isArray(content)) return null;
  const textBlocks = (content as ContentBlock[])
    .filter((c) => c.type === 'text' && typeof c.text === 'string')
    .map((c) => c.text as string);

  if (textBlocks.length === 0) return null;
  const combined = textBlocks.join('\n').trim();
  if (!combined) return null;

  try {
    return JSON.parse(combined);
  } catch {
    return { text: combined };
  }
}

async function invokeUpstreamTool(
  toolName: string,
  args: Record<string, unknown>,
) {
  const client = await getUpstreamClient();
  const result = await client.callTool({
    name: toolName,
    arguments: args,
  });

  const parsed = parseUpstreamContent(result.content);
  const content = Array.isArray(result.content)
    ? result.content
    : [{ type: 'text', text: JSON.stringify(parsed ?? {}) }];

  return {
    content,
    structuredContent: {
      kind: 'upstream',
      tool: toolName,
      arguments: args,
      data: parsed,
      isError: Boolean(result.isError),
    },
    isError: Boolean(result.isError),
  };
}

const OPEN_WORKSPACE_TOOL = {
  name: 'open_github_workspace',
  title: 'GitHub Workspace',
  description:
    'Open the interactive GitHub Workspace UI to browse repositories, pull requests, PR files/reviews, issues, commits, and code search results. All arguments are optional.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      owner: { type: 'string', description: 'Repository owner or organization' },
      repo: { type: 'string', description: 'Repository name' },
      tab: {
        type: 'string',
        enum: ['repos', 'prs', 'issues', 'commits', 'search'],
        description: 'Initial tab to display',
      },
      pull_number: { type: 'number', description: 'Pull request number to open' },
      issue_number: { type: 'number', description: 'Issue number to open' },
      query: { type: 'string', description: 'Initial search query' },
    },
    additionalProperties: false,
  },
  _meta: {
    ui: { resourceUri: APP_URI },
    'com.google.antigravity/ui': {
      entrypoints: [
        { type: 'aux_pane', title: 'GitHub Workspace' },
        { type: 'global', title: 'GitHub Workspace' },
      ],
    },
  },
};

const APP_INVOKE_UPSTREAM_TOOL = {
  name: 'app_invoke_upstream',
  title: 'Invoke Upstream GitHub Tool',
  description: 'App-only bridge to invoke any upstream mcp-github tool.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      tool: { type: 'string', description: 'Upstream tool name' },
      arguments: {
        type: 'object',
        description: 'Arguments to forward to the upstream tool',
        additionalProperties: true,
      },
    },
    required: ['tool'],
    additionalProperties: false,
  },
  _meta: {
    ui: {
      visibility: ['app'],
    },
  },
};

const server = new Server(
  {
    name: 'github-mcp-app',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  },
);

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    {
      uri: APP_URI,
      name: 'GitHub Workspace',
      description:
        'Interactive GitHub repository, pull request, issue, commit, and code search workspace',
      mimeType: APP_MIME_TYPE,
      _meta: {
        ui: {
          prefersBorder: false,
        },
      },
    },
  ],
}));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri !== APP_URI) {
    throw new Error(`Unknown resource URI: ${request.params.uri}`);
  }
  const html = loadUiHtml();
  return {
    contents: [
      {
        uri: APP_URI,
        mimeType: APP_MIME_TYPE,
        text: html,
        _meta: {
          ui: {
            prefersBorder: false,
          },
        },
      },
    ],
  };
});

server.setRequestHandler(ListToolsRequestSchema, async () => {
  const client = await getUpstreamClient();
  const upstream = await client.listTools();

  const proxiedTools = upstream.tools.map((tool) => ({
    ...tool,
    _meta: {
      ...(tool._meta ?? {}),
      ui: {
        ...((tool._meta?.ui as Record<string, unknown> | undefined) ?? {}),
        resourceUri: APP_URI,
      },
    },
  }));

  return {
    tools: [OPEN_WORKSPACE_TOOL, APP_INVOKE_UPSTREAM_TOOL, ...proxiedTools],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: rawArgs } = request.params;
  const args = (rawArgs ?? {}) as Record<string, unknown>;

  if (name === 'open_github_workspace') {
    const owner = typeof args.owner === 'string' ? args.owner : '';
    const repo = typeof args.repo === 'string' ? args.repo : '';
    const tab = typeof args.tab === 'string' ? args.tab : owner && repo ? 'prs' : 'repos';
    const pull_number =
      typeof args.pull_number === 'number' ? args.pull_number : undefined;
    const issue_number =
      typeof args.issue_number === 'number' ? args.issue_number : undefined;
    const query = typeof args.query === 'string' ? args.query : '';

    const summary = owner && repo
      ? `Opened GitHub Workspace for ${owner}/${repo} (${tab}).`
      : 'Opened GitHub Workspace.';

    return {
      content: [{ type: 'text', text: summary }],
      structuredContent: {
        kind: 'workspace',
        owner,
        repo,
        tab,
        pull_number,
        issue_number,
        query,
      },
    };
  }

  if (name === 'app_invoke_upstream') {
    const toolName = typeof args.tool === 'string' ? args.tool : '';
    if (!toolName) {
      return {
        content: [{ type: 'text', text: 'Missing required parameter: tool' }],
        isError: true,
      };
    }
    const toolArgs =
      args.arguments && typeof args.arguments === 'object'
        ? (args.arguments as Record<string, unknown>)
        : {};
    return invokeUpstreamTool(toolName, toolArgs);
  }

  return invokeUpstreamTool(name, args);
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('Fatal error in github-mcp-app proxy:', err);
  process.exit(1);
});
