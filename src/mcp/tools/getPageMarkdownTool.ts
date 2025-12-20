import { z } from "zod";
import type { ConfluenceClient } from "../../confluence/confluenceClient.js";
import { storageToMarkdown } from "../../confluence/storageToMarkdown.js";

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max) + "\n\n...[truncated]...";
}

export function registerGetPageMarkdownTool(
  server: any,
  confluence: ConfluenceClient,
  opts: { bodyMaxChars: number },
) {
  server.registerTool(
    "confluence_get_page_markdown",
    {
      description:
        "Get a Confluence page and convert body.storage (XHTML) to rough Markdown for readability.",
      inputSchema: {
        pageId: z.string().min(1).describe("Confluence page ID"),
        bodyMaxChars: z.number().int().min(1000).max(200000).optional(),
        includeMeta: z.boolean().optional().describe("Include title/url/version metadata"),
      },
    },
    async ({
      pageId,
      bodyMaxChars,
      includeMeta,
    }: {
      pageId: string;
      bodyMaxChars?: number;
      includeMeta?: boolean;
    }) => {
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

      const storage = page.body?.storage?.value ?? "";
      const md = storageToMarkdown(storage);

      const max = bodyMaxChars ?? opts.bodyMaxChars;
      const mdOut = truncate(md, max);

      const text = (includeMeta ?? true) ? `${meta}\n\n---\n\n${mdOut}` : mdOut;
      return { content: [{ type: "text", text }] };
    },
  );
}
