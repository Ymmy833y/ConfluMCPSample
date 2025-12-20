import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ConfluenceClient } from "../confluence/confluenceClient.js";
import { logger } from "../utils/logger.js";
import type { Env } from "../config/env.js";

import { registerSearchPagesTool } from "./tools/searchPagesTool.js";
import { registerGetPageTool } from "./tools/getPageTool.js";
import { registerGetPageMarkdownTool } from "./tools/getPageMarkdownTool.js";
import { registerSearchAndFetchTool } from "./tools/searchAndFetchTool.js";
import { registerGetPageByTitleTool } from "./tools/getPageByTitleTool.js";

export async function startMcpServer(env: Env) {
  const server = new McpServer({
    name: "confluence-mcp",
    version: "0.1.0",
  });

  const confluence = new ConfluenceClient({
    baseUrl: env.CONFLUENCE_BASE_URL,
    email: env.CONFLUENCE_EMAIL,
    apiToken: env.CONFLUENCE_API_TOKEN,
  });

  registerSearchPagesTool(server as any, confluence);
  registerGetPageTool(server as any, confluence);
  registerGetPageMarkdownTool(server as any, confluence, {
    bodyMaxChars: env.CONFLUENCE_BODY_MAX_CHARS,
  });
  registerSearchAndFetchTool(server as any, confluence, {
    bodyMaxChars: env.CONFLUENCE_BODY_MAX_CHARS,
  });
  registerGetPageByTitleTool(server as any, confluence, {
    bodyMaxChars: env.CONFLUENCE_BODY_MAX_CHARS,
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);

  logger.info("Confluence MCP Server running on stdio");
}
