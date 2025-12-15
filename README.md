# VS Code の Copilot から Confluence を MCP 経由で疎通させる手順

## Step1「VS Code に MCP サーバーを追加」
1. コマンドパレット（Ctrl+Shift+P）→ MCP: Add Server を実行
2. 接続タイプ：`HTTP`
3. サーバーURL：`https://mcp.atlassian.com/v1/sse`
4. 名前：`atlassian-mcp-server`
5. 認証の許可
   <img src="./assets/スクリーンショット 2025-12-15 201131.png">
   <img src="./assets/スクリーンショット 2025-12-15 201140.png">
6. ブラウザからVSCodeからのアクセスを許可
   <img src="./assets/スクリーンショット 2025-12-15 201232.png">
   <img src="./assets/スクリーンショット 2025-12-15 201259.png">
   <img src="./assets/スクリーンショット 2025-12-15 201324.png">

## Step2「MCPサーバーの起動」
1. コマンドパレット（Ctrl+Shift+P）→ MCP: List Servers を実行
2. `atlassian-mcp-server` を起動
   <img src="./assets/スクリーンショット 2025-12-15 202115.png">
   <img src="./assets/スクリーンショット 2025-12-15 202133.png">

## Step3「Copilot Chat を Agent モードで使う」
1. Chat を開く（VS Code の Chat View）
2. モードを Agent に変更
3. ツールピッカーで Atlassian MCP のツールが選べることを確認
   <img src="./assets/スクリーンショット 2025-12-15 202722.png">

## Step4「いさ使うぞっ！」
<img src="./assets/スクリーンショット 2025-12-15 203721.png">

