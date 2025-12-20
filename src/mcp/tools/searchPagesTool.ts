import { z } from "zod";
import type { ConfluenceClient } from "../../confluence/confluenceClient.js";
import { normalizeSearchResults } from "../../confluence/searchResultNormalize.js";

export function registerSearchPagesTool(server: any, confluence: ConfluenceClient) {
  server.registerTool(
    "confluence_search_pages",
    {
      description:
        'Search Confluence pages by CQL (Confluence Query Language). Example CQL: type=page AND text~"keyword" ORDER BY lastmodified DESC',
      inputSchema: {
        cql: z.string().min(1).describe("CQL query string"),
        limit: z.number().int().min(1).max(25).optional().describe("Max results (1-25)"),
        start: z.number().int().min(0).optional().describe("Offset (0-based)"),
      },
    },
    async ({ cql, limit, start }: { cql: string; limit?: number; start?: number }) => {
      const data = await confluence.searchByCql({ cql, limit, start });
      const items = normalizeSearchResults(data);

      const lines = items.map((it) => {
        const space = it.spaceKey ? ` | space: ${it.spaceKey}` : "";
        const when = it.updated ? ` | updated: ${it.updated}` : "";
        return `- ${it.title} (id=${it.id})${space}${when}\n  ${it.url ?? "(no url)"}`;
      });

      const text =
        lines.length > 0 ? `Found ${lines.length} result(s):\n\n${lines.join("\n")}` : "No results.";

      return { content: [{ type: "text", text }] };
    },
  );
}
