import type { ConfluenceSearchResponse } from "./confluenceTypes.js";

export type NormalizedSearchItem = {
  id: string;
  title: string;
  url: string | null;
  spaceKey: string | undefined;   // ★ optional をやめる
  updated: string | undefined;    // ★ optional をやめる
};

export function stripSearchHighlight(s: string): string {
  return s.replace(/@@@hl@@@/g, "").replace(/@@@endhl@@@/g, "");
}

export function normalizeSearchResults(resp: ConfluenceSearchResponse): NormalizedSearchItem[] {
  const results = resp.results ?? [];

  const mapped: Array<NormalizedSearchItem | null> = results.map((r) => {
    const c = r.content ?? r;
    const id = c.id;
    const title = c.title;
    const base = c._links?.base ?? r._links?.base ?? "";
    const webui = c._links?.webui ?? r._links?.webui ?? "";

    if (!id || !title) return null;

    const url = base && webui ? `${base}${webui}` : null;

    return {
      id,
      title: stripSearchHighlight(title),
      url,
      spaceKey: c.space?.key,
      updated: c.version?.when,
    };
  });

  return mapped.filter((x): x is NormalizedSearchItem => x !== null);
}
