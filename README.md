# Sentir

Cursor-like autocompletion for every web page.

# Demo


https://github.com/user-attachments/assets/cd201e95-1d31-4b30-914d-276166da7dd5


# Monorepo Structure

This repository is a **monorepo** containing four related projects:

| Project | Framework | Package Manager | Purpose |
|---|---|---|---|
| `sentir` | React + Vite + Turborepo | pnpm | Browser extension |
| `sentir-api` | Bun HTTP server | bun | Backend API (Gemini AI proxy) |
| `sentir-common` | TypeScript | bun | Shared Zod schemas & types |
| `sentir-playground` | SvelteKit + Storybook | bun | UI playground & component testing |

Everything is written in TypeScript.

> **Why two package managers?** `sentir` is built on a Turborepo boilerplate that requires `pnpm`. The rest of the projects use `bun` for its speed and built-in TypeScript support. `sentir-common` is shared via `bun link` so it can be used by `sentir-api` without publishing to npm.

# Prerequisites

Install the following tools before setting up the project:

- **Node.js** ≥ 22.12.0 — use [nvm](https://github.com/nvm-sh/nvm) (`nvm install` in the repo root reads `.nvmrc` automatically)
- **pnpm** 9.x — `npm install -g pnpm`
- **bun** 1.x — https://bun.sh/docs/installation

**Windows only** — set up Git line endings once after installing Git:
```sh
git config --global core.eol lf
git config --global core.autocrlf input
```
This ensures bash scripts work correctly and avoids conflicts with Linux/macOS contributors.

# Setup

1. Clone the repo:
   ```sh
   git clone https://github.com/JaryJay/sentir.git
   cd sentir
   ```

2. Install all dependencies and link `sentir-common`:

   **macOS/Linux:**
   ```sh
   bash ./i.sh
   ```

   **Windows:**
   ```bat
   i.bat
   ```

   This script:
   - Installs `sentir-common` dependencies and registers it via `bun link`
   - Installs `sentir` dependencies (pnpm)
   - Installs `sentir-api` dependencies (bun)

3. Set up environment variables for the API:
   ```sh
   cp sentir-api/.env.example sentir-api/.env
   ```
   Open `sentir-api/.env` and fill in your `GEMINI_API_KEY`. Get a free key from [Google AI Studio](https://aistudio.google.com/apikey).

   > The `sentir` extension's `.env` is copied automatically from `.example.env` during `pnpm install`.

# Running

## All services at once

**Windows (Windows Terminal required):**
```sh
pnpm dev
```

**macOS/Linux:**
```sh
bash ./dev.sh
```

This opens three terminals running `sentir-api`, `sentir`, and `sentir-playground` concurrently.

## Individual services

**`sentir-api`** (backend, port 3000):
```sh
cd sentir-api
bun run dev
```

**`sentir`** (browser extension):
```sh
cd sentir
pnpm dev
```
Then load the `sentir/dist` directory as an unpacked extension in Chrome (`chrome://extensions` → Developer mode → Load unpacked). See [the `sentir` README](./sentir/README.md) for Firefox instructions.

**`sentir-playground`** (UI playground, port 5173):
```sh
cd sentir-playground
bun run dev
```

# Testing

| Project | Command | Notes |
|---|---|---|
| `sentir` | `cd sentir && pnpm test` | Vitest unit tests |
| `sentir-api` | `cd sentir-api && bun test` | Bun test runner |
| `sentir-playground` | `cd sentir-playground && bun run test` | Playwright e2e + Vitest unit |

# Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines on branching, commit messages, code style, and the PR process.
