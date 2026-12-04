# App metadata

Optional information that lets people and AI agents choose an app by what they want to do. The format is defined in [`schema/apps.schema.json`](../schema/apps.schema.json).

## Compatibility

- `apps.json` is still an array.
- The required fields are `id`, `url`, `title`, `hostname` and `addedAt`. Their meaning is unchanged.
- Every new field is optional. Readers should ignore fields they do not know.
- Validation rejects fields that are not defined. Update the schema when adding a field.

## Fields

| Field | Meaning | Related concept |
| --- | --- | --- |
| `title` (existing) | App name | Web App Manifest `name` |
| `description` | What the app is for | Manifest `description`, `description` in the MCP Registry `server.json` |
| `categories` | List of categories | Manifest `categories` |
| `exampleTasks` | Typical tasks | Similar to Manifest `shortcuts`, without URLs |
| `inputFormats` | Accepted formats (`mimeType`, `extensions`, `description`) | `accept` in Manifest `file_handlers` / `share_target` |
| `outputFormats` | Produced formats (same shape) | None |
| `integrations` | Links with other apps (`app`, `direction`, `method`, `data`, `description`) | `web-share-target` is Manifest `share_target` |
| `mcp` | MCP support (`provides`, `consumes`, `tools`) | `tools` uses the `name` / `description` of MCP tools |
| `requirements` | Operating conditions (below) | No direct counterpart in the Manifest or `server.json` |

- `integrations[].app`: the `title` of the other app.
- `integrations[].direction`: `send` or `receive`, seen from this app.
- `integrations[].method`: `url`, `web-share-target`, `broadcast-channel`, `shared-storage` (storage shared inside the browser), `p2p`, `mcp`, `file`, `other`.
- `mcp`: an absent field means "unknown". For "no MCP support", set both `provides` and `consumes` to `false`. Summarise exposed tools in `tools`.
- `requirements`: `browsers`, `pwa` (installable as a PWA), `mistl` (`required` / `optional` / `not-needed`), `offline` (`full` / `partial` / `none`), `aiKey` (whether an AI key is needed: `required` / `optional` / `not-needed`), `notes`.

## Rules for filling in

- Write only facts that can be confirmed in the app's README and code.
- Leave out anything you cannot confirm. An omitted field means "unknown", not "unsupported".

## Catalog data and access rights are managed separately

The catalog only describes what an app can do. It **never** contains:

- API keys, tokens, passwords or other secrets
- the state of permissions a user has granted
- room IDs, invitation links or user data

`requirements.aiKey` only says whether a key is needed, never its value. Rights and secrets are managed by each app or runtime on the user's side. Being listed in the catalog does not grant any permission to use an app.

The schema rejects undefined fields, but it cannot judge the content of free text. Check during review that descriptions contain no secrets.

## Example (fictional app)

```json
{
  "id": "00000000-0000-4000-8000-000000000000",
  "url": "https://example.com/",
  "title": "Example Memo",
  "hostname": "example.com",
  "addedAt": 0,
  "description": "Write and keep short memos.",
  "categories": ["productivity"],
  "exampleTasks": ["Write a shopping memo"],
  "outputFormats": [{ "mimeType": "text/markdown", "extensions": [".md"] }],
  "mcp": { "provides": false, "consumes": false },
  "requirements": { "offline": "full", "aiKey": "not-needed" }
}
```

## Checks

They need only Node.js and no network.

```sh
node scripts/validate.js   # validate apps.json
node scripts/evaluate.js   # evaluate the tasks
node --test                # tests
```
