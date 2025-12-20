import { z } from "zod";
import type { ConfluenceClient } from "../../confluence/confluenceClient.js";
import { storageToMarkdown } from "../../confluence/storageToMarkdown.js";

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max) + "\n\n...[truncated]...";
}

export function registerGetPageByTitleTool(
  server: any,
  confluence: ConfluenceClient,
  opts: { bodyMaxChars: number },
) {
  server.registerTool(
    "confluence_get_page_by_title",
    {
      description:
        "Get a Confluence page by spaceKey and exact title. Optionally convert body.storage to Markdown.",
      inputSchema: {
        spaceKey: z.string().min(1),
        title: z.string().min(1),
        asMarkdown: z.boolean().optional(),
        bodyMaxChars: z.number().int().min(1000).max(200000).optional(),
      },
    },
    async ({
      spaceKey,
      title,
      asMarkdown,
      bodyMaxChars,
    }: {
      spaceKey: string;
      title: string;
      asMarkdown?: boolean;
      bodyMaxChars?: number;
    }) => {
      const page = await confluence.getPageByTitle({
        spaceKey,
        title,
        expand: "body.storage,version,space",
      });

      if (!page) {
        return {
          content: [
            {
              type: "text",
              text: `No page found for spaceKey="${spaceKey}", title="${title}".`,
            },
          ],
        };
      }

      const base = page._links?.base ?? "";
      const webui = page._links?.webui ?? "";
      const url = base && webui ? `${base}${webui}` : "(no url)";

      const meta = [
        `title: ${page.title}`,
        `id: ${page.id}`,
        page.space?.key ? `space: ${page.space.key}` : undefined,
        page.version?.when ? `updated: ${page.version.when}` : undefined,
        `url: ${url}`,
      ]
        .filter(Boolean)
        .join("\n");

      const storage = page.body?.storage?.value ?? "";
      const wantMd = asMarkdown ?? true;
      const body = wantMd ? storageToMarkdown(storage) : storage;

      const max = bodyMaxChars ?? opts.bodyMaxChars;
      const bodyOut = truncate(body, max);

      return { content: [{ type: "text", text: `${meta}\n\n---\n\n${bodyOut}` }] };
    },
  );
}
