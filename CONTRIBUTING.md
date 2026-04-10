# Contributing to Sentir

Thank you for your interest in contributing! This document covers everything you need to get started.

## Prerequisites

Before you begin, install the following tools:

| Tool | Version | Install |
|---|---|---|
| Node.js | ≥ 22.12.0 | [nvm](https://github.com/nvm-sh/nvm) (run `nvm install` in the repo root) |
| pnpm | 9.x | `npm install -g pnpm` |
| bun | 1.x | https://bun.sh/docs/installation |

**Windows only** — configure Git line endings once:
```sh
git config --global core.eol lf
git config --global core.autocrlf input
```

## Setting Up the Repository

1. Fork the repository on GitHub, then clone your fork:
   ```sh
   git clone https://github.com/<your-username>/sentir.git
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

3. Set up the API environment variables:
   ```sh
   cp sentir-api/.env.example sentir-api/.env
   ```
   Edit `sentir-api/.env` and fill in your `GEMINI_API_KEY`. Get a free key from [Google AI Studio](https://aistudio.google.com/apikey).

## Branching

- Branch off `main` for all changes.
- Use descriptive branch names:
  - `feat/short-description` for new features
  - `fix/short-description` for bug fixes
  - `docs/short-description` for documentation changes
  - `chore/short-description` for tooling/config changes

## Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>: <short summary>
```

Common types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`

Examples:
```
feat: add debounce to completion requests
fix: handle empty input text in replace completion
docs: update sentir-api README with endpoint details
```

## Code Style

The project uses **Prettier** for formatting and **ESLint** for linting.

Format and lint the `sentir` extension:
```sh
cd sentir
pnpm prettier   # check formatting
pnpm lint       # check and auto-fix lint issues
```

Your editor should pick up `.prettierrc` and `eslint.config.ts` automatically if you have the Prettier and ESLint extensions installed.

## Running Tests

| Project | Command |
|---|---|
| `sentir` | `cd sentir && pnpm test` |
| `sentir-api` | `cd sentir-api && bun test` |
| `sentir-playground` | `cd sentir-playground && bun run test` |

Run tests before submitting a PR to make sure nothing is broken.

## Pull Request Process

1. Make sure your branch is up to date with `main`.
2. Run the relevant tests and linting (see above).
3. Open a pull request against `main` with a clear title and description:
   - What does this PR change and why?
   - Any relevant issue numbers (`Closes #123`).
4. A maintainer will review your PR. Please respond to review comments promptly.
5. Once approved, your PR will be merged by a maintainer.

## Project Structure

See the [root README](./README.md) for an overview of the monorepo layout and how to run all services.
