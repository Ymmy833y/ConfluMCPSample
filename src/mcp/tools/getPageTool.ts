import { z } from "zod";
import type { ConfluenceClient } from "../../confluence/confluenceClient.js";

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max) + "\n\n...[truncated]...";
}

export function registerGetPageTool(server: any, confluence: ConfluenceClient) {
  server.registerTool(
    "confluence_get_page",
    {
      description:
        "Get a Confluence page by pageId. Returns title, url, metadata and body.storage (XML).",
      inputSchema: {
        pageId: z.string().min(1).describe("Confluence page ID"),
        bodyMaxChars: z.number().int().min(1000).max(200000).optional().describe("Override output limit"),
      },
    },
    async ({ pageId, bodyMaxChars }: { pageId: string; bodyMaxChars?: number }) => {
      const page = await confluence.getPage({ id: pageId, expand: "body.storage,version,space" });

      const base = page._links?.base ?? "";
      const webui = page._links?.webui ?? "";
      const url = base && webui ? `${base}${webui}` : "(no url)";

      const meta = [
        `title: ${page.title}`,
        `id: ${page.id}`,
        page.space?.key ? `space: ${page.space.key}` : undefined,
        page.version?.number ? `version: ${page.version.number}` : undefined,
        page.version?.when ? `updated: ${page.version.when}` : undefined,
        `url: ${url}`,
      ]
        .filter(Boolean)
        .join("\n");

      const body = page.body?.storage?.value ?? "";
      const max = bodyMaxChars ?? 20000;
      const bodyOut = truncate(body, max);

      const text = `${meta}\n\n---\n\nbody.storage:\n\n${bodyOut}`;
      return { content: [{ type: "text", text }] };
    },
  );
}
