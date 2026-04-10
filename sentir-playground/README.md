# sentir-playground

A SvelteKit application used as a UI playground and component testing environment for Sentir. It hosts Storybook stories for UI components and Playwright end-to-end tests.

## Development

Start the dev server (runs on `http://localhost:5173`):

```sh
bun run dev
```

## Storybook

Browse and develop UI components in isolation:

```sh
bun run storybook
```

Storybook runs on `http://localhost:6006`.

## Testing

Run all tests (Playwright e2e + Vitest unit):

```sh
bun run test
```

Run only unit tests:

```sh
bun run test:unit
```

Run only end-to-end tests:

```sh
bun run test:e2e
```

## Building

```sh
bun run build
```

Preview the production build:

```sh
bun run preview
```
