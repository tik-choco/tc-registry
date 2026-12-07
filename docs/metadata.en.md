# App metadata

The catalog accepts optional details that help people find an app and understand what it supports. Existing entries with only `id`, `url`, `title`, `hostname` and `addedAt` are valid. The catalog remains a JSON array. [App schema](../schema/apps.schema.json)

| Field | Value |
| --- | --- |
| `description` | The app's purpose, as plain text or text keyed by `en`, `ja` and `zh`. Include at least one language when using an object. |
| `categories` | A list of category names. |
| `formats` | A list of supported formats, such as MIME types or file extensions. |
| `integrations` | A list of the names of apps or services it can work with. |
| `mcp` | A boolean that is `true` when the app supports MCP and `false` when it does not. |
| `requirements` | A list of operating conditions, such as browser capabilities. |

Use only details confirmed by the app's documentation or code. Omit fields whose values are unknown. Omit empty lists. List items and descriptions must contain text.

## Metadata example

```json
{
  "description": { "en": "Write and keep short notes.", "ja": "短いメモを書いて保存する。" },
  "categories": ["productivity"],
  "formats": ["text/markdown", ".md"],
  "integrations": ["Example Documents"],
  "mcp": false,
  "requirements": ["A browser with local storage"]
}
```

## Catalog data and access rights

Keep access rights and credentials in the app or runtime. A catalog listing grants no access. Keep API keys, tokens, passwords, granted permissions, invitation links and user data out of catalog entries. Review free text for sensitive content before publication.
