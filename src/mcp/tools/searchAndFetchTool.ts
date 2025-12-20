import { z } from "zod";
import type { ConfluenceClient } from "../../confluence/confluenceClient.js";
import { storageToMarkdown } from "../../confluence/storageToMarkdown.js";
import { normalizeSearchResults } from "../../confluence/searchResultNormalize.js";

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max) + "\n\n...[truncated]...";
}

export function registerSearchAndFetchTool(
  server: any,
  confluence: ConfluenceClient,
  opts: { bodyMaxChars: number },
) {
  server.registerTool(
    "confluence_search_and_fetch",
    {
      description:
        "Run a CQL search and fetch the top N pages. Optionally returns Markdown-converted bodies. Continues even if a page fetch fails (e.g., 404).",
      inputSchema: {
        cql: z.string().min(1).describe("CQL query string"),
        limit: z.number().int().min(1).max(10).optional().describe("Fetch top N pages (1-10)"),
        asMarkdown: z.boolean().optional().describe("Convert body.storage to Markdown"),
        bodyMaxCharsPerPage: z.number().int().min(1000).max(200000).optional(),
        includeMeta: z.boolean().optional().describe("Include each page's metadata header"),
      },
    },
    async ({
      cql,
      limit,
      asMarkdown,
      bodyMaxCharsPerPage,
      includeMeta,
    }: {
      cql: string;
      limit?: number;
      asMarkdown?: boolean;
      bodyMaxCharsPerPage?: number;
      includeMeta?: boolean;
    }) => {
      const n = limit ?? 3;

      // 1) search
      const search = await confluence.searchByCql({ cql, limit: n, start: 0 });
      const items = normalizeSearchResults(search);

      if (items.length === 0) {
        return { content: [{ type: "text", text: "No results." }] };
      }

      const maxBody = bodyMaxCharsPerPage ?? opts.bodyMaxChars;
      const wantMd = asMarkdown ?? true;
      const wantMeta = includeMeta ?? true;

      const pagesText: string[] = [];

      // 2) fetch each page by normalized id
      for (const it of items) {
        try {
          const page = await confluence.getPage({ id: it.id, expand: "body.storage,version,space" });

          const base = page._links?.base ?? "";
          const webui = page._links?.webui ?? "";
          const url = base && webui ? `${base}${webui}` : it.url ?? "(no url)";

          const meta = [
            `# ${page.title}`,
            `id: ${page.id}`,
            page.space?.key ? `space: ${page.space.key}` : undefined,
            page.version?.when ? `updated: ${page.version.when}` : undefined,
            `url: ${url}`,
          ]
            .filter(Boolean)
            .join("\n");

          const storage = page.body?.storage?.value ?? "";
          const body = wantMd ? storageToMarkdown(storage) : storage;
          const bodyOut = truncate(body, maxBody);

          pagesText.push(wantMeta ? `${meta}\n\n---\n\n${bodyOut}` : bodyOut);
        } catch (e: any) {
          const msg = e?.message ?? String(e);
          pagesText.push(
            `# ${it.title}\nid: ${it.id}\nurl: ${it.url ?? "(no url)"}\n\n---\n\n[fetch failed]\n${msg}`,
          );
        }
      }

      const header = `Fetched ${pagesText.length} page(s) from CQL:\n${cql}\n`;
      const text = `${header}\n\n====================\n\n${pagesText.join(
        "\n\n====================\n\n",
      )}`;

      return { content: [{ type: "text", text }] };
    },
  );
}
