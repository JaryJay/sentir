# sentir-common

Shared Zod schemas and TypeScript types used by both the `sentir` browser extension and `sentir-api`.

## Contents

- **`PromptRequest`** — the request payload sent from the extension to the API
- **`Completion`** — a discriminated union of `InsertCompletion`, `ReplaceCompletion`, and `NoopCompletion`
- **`CompletionsResponse`** — the response payload returned by the API

## Local linking

This package is not published to npm. It is shared locally using `bun link`:

```sh
# Run once in this directory to register the package globally
cd sentir-common
bun install
bun link
```

`sentir-api` then picks it up via `"sentir-common": "link:sentir-common"` in its `package.json`. The root `i.sh` / `i.bat` scripts handle this automatically.

If the link ever breaks (e.g. after clearing global bun state), re-run `bun link` in this directory.

## Making changes

After editing types or schemas, no rebuild step is needed — both consumers import TypeScript source directly.
