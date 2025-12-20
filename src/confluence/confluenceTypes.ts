export type ConfluenceSearchResponse = {
  results: Array<{
    // Cloudのsearchは content配下に入ることが多い
    content?: {
      id?: string;
      type?: string;
      title?: string;
      space?: { key?: string; name?: string };
      version?: { number?: number; when?: string; by?: { displayName?: string } };
      _links?: { base?: string; webui?: string; self?: string };
    };

    // 互換のため直下にも置く（環境差吸収）
    id?: string;
    type?: string;
    title?: string;
    space?: { key?: string; name?: string };
    version?: { number?: number; when?: string; by?: { displayName?: string } };
    _links?: { base?: string; webui?: string; self?: string };

    // search特有（ハイライト等）
    excerpt?: string;
  }>;
  start?: number;
  limit?: number;
  size?: number;
  _links?: { next?: string };
};

export type ConfluenceContentResponse = {
  id: string;
  type: string;
  title: string;
  space?: { key?: string; name?: string };
  version?: { number?: number; when?: string; by?: { displayName?: string } };
  body?: {
    storage?: { value?: string; representation?: string };
  };
  _links?: {
    base?: string;
    webui?: string;
    self?: string;
  };
};

export type ConfluenceContentListResponse = {
  results: ConfluenceContentResponse[];
  start?: number;
  limit?: number;
  size?: number;
  _links?: { next?: string };
};
