import { AppError } from "../utils/errors.js";
import { joinUrl } from "./confluenceUrl.js";
import type {
  ConfluenceContentListResponse,
  ConfluenceContentResponse,
  ConfluenceSearchResponse,
} from "./confluenceTypes.js";

export type ConfluenceClientConfig = {
  baseUrl: string; // e.g. https://your-domain.atlassian.net/wiki
  email: string;
  apiToken: string;
};

export class ConfluenceClient {
  constructor(private readonly cfg: ConfluenceClientConfig) {}

  private authHeader(): string {
    const token = Buffer.from(`${this.cfg.email}:${this.cfg.apiToken}`).toString("base64");
    return `Basic ${token}`;
  }

  private async getJson<T>(
    path: string,
    query?: Record<string, string | number | undefined>,
  ): Promise<T> {
    const url = new URL(joinUrl(this.cfg.baseUrl, path));
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined) url.searchParams.set(k, String(v));
      }
    }

    const res = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Authorization: this.authHeader(),
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      // ★ 修正: どのURLで落ちたか必ず分かるようにする
      throw new AppError(
        `Confluence API error: ${res.status} ${res.statusText} (${url.toString()})`,
        "CONFLUENCE_HTTP_ERROR",
        { url: url.toString(), status: res.status, body },
      );
    }

    return (await res.json()) as T;
  }

  /**
   * CQL検索: /rest/api/search?cql=...
   * baseUrlに /wiki を含めている前提（Cloud）。
   */
  async searchByCql(params: {
    cql: string;
    limit?: number;
    start?: number;
  }): Promise<ConfluenceSearchResponse> {
    return this.getJson<ConfluenceSearchResponse>("/rest/api/search", {
      cql: params.cql,
      limit: params.limit ?? 10,
      start: params.start ?? 0,
    });
  }

  /**
   * ページ取得: /rest/api/content/{id}?expand=body.storage,version,space
   */
  async getPage(params: { id: string; expand?: string }): Promise<ConfluenceContentResponse> {
    return this.getJson<ConfluenceContentResponse>(
      `/rest/api/content/${encodeURIComponent(params.id)}`,
      { expand: params.expand ?? "body.storage,version,space" },
    );
  }

  /**
   * ページを spaceKey + title(完全一致) で取得: /rest/api/content?spaceKey=...&title=...
   */
  async getPageByTitle(params: {
    spaceKey: string;
    title: string;
    expand?: string;
  }): Promise<ConfluenceContentResponse | null> {
    const data = await this.getJson<ConfluenceContentListResponse>("/rest/api/content", {
      spaceKey: params.spaceKey,
      title: params.title,
      expand: params.expand ?? "body.storage,version,space",
      limit: 1,
    });

    return data.results?.[0] ?? null;
  }
}
