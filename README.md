# tc-registry

Simple JSON-based registry.

## Add an app
1. Open [Issues](https://github.com/tik-choco/tc-registry/issues)
2. Choose the **App Add Request** template
3. Fill in `App name` and `URL`, then create the issue

> GitHub Actions creates a pull request automatically.
> The automation runs for issues that start with `Add app:`.

## Data structure
- `id` (UUID v4)
- `url`
- `title`
- `hostname` (derived from the URL)
- `addedAt` (Unix epoch milliseconds)

Entries may also carry optional metadata describing what an app can do. The catalog never holds secrets or permissions.

- [App metadata (English)](docs/metadata.en.md) / [アプリのメタデータ (日本語)](docs/metadata.ja.md)
- [Schema](schema/apps.schema.json)

## Checks

Run these checks locally with Node.js. Validation checks that IDs are unique and hostnames match their URLs.

```sh
node scripts/validate.js
node --test
```

## Raw data
- `https://raw.githubusercontent.com/tik-choco/tc-registry/main/apps.json`
