# 自前のMCPサーバーを立ててコンフルのデータを取得する

## 1. VS Code の MCP 設定に “このサーバを起動するコマンド” を登録する

### まず build を作る

（VS Code から起動するのは build を推奨。devだとホットリロード等で挙動が揺れる）

```bash
npm run build
```

### `.vscode/mcp.json` を作る（ワークスペース直下）

`<ABSOLUTE_PATH>` はPCの絶対パスに置き換え。

```json
{
  "servers": {
    "confluence-mcp": {
      "command": "node",
      "args": ["<ABSOLUTE_PATH>/ConfluMCPSample/build/index.js"],
      "env": {
        "CONFLUENCE_BASE_URL": "https://your-domain.atlassian.net/wiki",
        "CONFLUENCE_EMAIL": "you@example.com",
        "CONFLUENCE_API_TOKEN": "xxxx",
        "CONFLUENCE_BODY_MAX_CHARS": "20000"
      }
    }
  }
}
```

> `.env` 読み込みにしていても、VS Code 側から起動する場合は `env` に書いておくのが確実（実行ディレクトリが変わることがあるので）。


## 2) VS Code で MCP サーバを起動・接続

VS Code のコマンドパレット（`Ctrl+Shift+P`）で、次のような操作をします：

* `MCP: Start Servers`（または `MCP: Start Server`）
* `confluence-mcp` を選択

ここでエラーが出なければ接続OKです。
（もし「MCP」系コマンドが出てこない場合、CopilotのAgent/MCP対応が有効になっていない可能性がある）

---

## 3) Copilot Chat（Agent）からツールを呼んで動作確認

Copilot Chat（Agentモード）で、例えばこう聞きます。

* 直近更新ページを探す
  「Confluenceで直近更新のページを10件検索して」

* CQLを指定して検索
  「Confluenceで `type=page AND text~"runbook" ORDER BY lastmodified DESC` を実行して、結果を出して」

* 取得したIDで本文取得
  「上の結果の `id=xxxxx` のページ本文を取得して要約して」

うまくいくと、裏で `confluence_search_pages` → `confluence_get_page` が呼ばれます。
