# sentir-api

The backend API for the Sentir browser extension. It receives completion requests from the extension and proxies them to the [Google Gemini](https://ai.google.dev/) API, returning structured text completions.

## How it works

The extension sends a `POST /api/v0/complete` request with context about the focused input field (current value, surrounding text, page URL, label, placeholder). The API forwards this to Gemini and returns one or more completion suggestions with their type (`insert`, `replace`, or `noop`) and position information.

## Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v0/complete` | Request AI completions for an input field |

Request body schema is defined in [`sentir-common`](../sentir-common/src/types.ts) as `PromptRequest`.

Response body schema is `CompletionsResponse` (also in `sentir-common`).

## Setup

1. Copy the example env file:
   ```sh
   cp .env.example .env
   ```
2. Add your Gemini API key to `.env`:
   ```
   GEMINI_API_KEY=your_key_here
   ```
   Get a free key at [Google AI Studio](https://aistudio.google.com/apikey).

## Development

```sh
bun run dev
```

The server starts on `http://localhost:3000` with hot reload enabled.

## Testing

```sh
bun test
```
