# アプリのメタデータ

人と AI エージェントが、目的からアプリを選ぶための任意の情報です。形式の定義は [`schema/apps.schema.json`](../schema/apps.schema.json) です。

## 互換性

- `apps.json` は配列のままです。
- 必須の項目は `id` / `url` / `title` / `hostname` / `addedAt` の5つで、意味も変わりません。
- 追加の項目はすべて任意です。読み手は知らない項目を無視してください。
- 定義にない項目は検証でエラーになります。項目を増やすときはスキーマも更新します。

## 項目

| 項目 | 内容 | 対応する考え方 |
| --- | --- | --- |
| `title` (既存) | アプリ名 | Web App Manifest `name` |
| `description` | 用途の説明 | Manifest `description`、MCP Registry `server.json` の `description` |
| `categories` | 分類の一覧 | Manifest `categories` |
| `exampleTasks` | 代表的なタスク例 | Manifest `shortcuts` に近いが、URL は持たない |
| `inputFormats` | 受け取れる形式 (`mimeType`, `extensions`, `description`) | Manifest `file_handlers` / `share_target` の `accept` |
| `outputFormats` | 出力できる形式 (同上) | 対応なし |
| `integrations` | 連携先 (`app`, `direction`, `method`, `data`, `description`) | `web-share-target` は Manifest `share_target` |
| `mcp` | MCP 対応 (`provides`, `consumes`, `tools`) | `tools` は MCP のツールの `name` / `description` |
| `requirements` | 動作条件 (下記) | Manifest や `server.json` に直接の対応はない |

- `integrations[].app`: 相手アプリの `title`。
- `integrations[].direction`: このアプリから見て `send` (送る) または `receive` (受け取る)。
- `integrations[].method`: `url`, `web-share-target`, `broadcast-channel`, `shared-storage` (ブラウザ内の共有保存領域), `p2p`, `mcp`, `file`, `other`。
- `mcp`: 項目がなければ「不明」です。「なし」は `provides` と `consumes` を両方 `false` にします。公開するツールがあれば `tools` に概要を書きます。
- `requirements`: `browsers` (対応ブラウザ)、`pwa` (PWA としてインストールできるか)、`mistl` (`required` / `optional` / `not-needed`)、`offline` (`full` / `partial` / `none`)、`aiKey` (AI のキーが要るか: `required` / `optional` / `not-needed`)、`notes`。

## 記入のルール

- そのアプリの README とコードで確かめられる事実だけを書きます。
- 確かめられない項目は書きません (省略は「不明」で、「非対応」ではありません)。

## 登録情報と利用権限は分けて管理する

このカタログは「何ができるか」の記述だけを持ちます。次のものは **一切載せません**。

- API キー、トークン、パスワードなどの秘密
- 利用者が与えた許可の状態
- Room ID、招待リンク、利用者のデータ

`requirements.aiKey` は「キーが必要か」を示すだけで、キーの値は書きません。権限と秘密は、利用者側の各アプリや実行環境が管理します。カタログに載っていることは、利用を許可することを意味しません。

スキーマは定義にない項目を拒否しますが、説明文の中身までは判定できません。文章に秘密が含まれていないかは、変更のレビューで確認してください。

## 例 (架空のアプリ)

```json
{
  "id": "00000000-0000-4000-8000-000000000000",
  "url": "https://example.com/",
  "title": "Example Memo",
  "hostname": "example.com",
  "addedAt": 0,
  "description": "短いメモを書いて保存する。",
  "categories": ["productivity"],
  "exampleTasks": ["買い物のメモを書く"],
  "outputFormats": [{ "mimeType": "text/markdown", "extensions": [".md"] }],
  "mcp": { "provides": false, "consumes": false },
  "requirements": { "offline": "full", "aiKey": "not-needed" }
}
```

## 検証

Node.js だけで、ネットワークを使わずに実行できます。

```sh
node scripts/validate.js   # apps.json の検証
node scripts/evaluate.js   # タスクの評価
node --test                # テスト
```
