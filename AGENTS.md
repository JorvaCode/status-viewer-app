# AGENTS.md

## Project

Angular 22 single-page app (TypeScript 6, SCSS, Bootstrap 5). Single package — not a monorepo. Backend at `http://localhost:8080` (hardcoded in `src/app/auth.service.ts`).

## Commands

```bash
npm install          # install deps (npm 11.18.0, uses package-lock.json)
npm start            # dev server at http://localhost:4200/
npm run build        # production build → dist/status-viewer-app/
npm run lint         # ESLint via angular-eslint (src/**/*.ts, src/**/*.html)
npm test             # Jasmine tests in ChromeHeadless (single run, no watch)
npx prettier --check .   # format check (printWidth 100, single quotes)
npx prettier --write .   # auto-format
```

**No explicit typecheck script.** TS checking runs implicitly via `ng build` and `ng test`.

## Verification order

```
lint → test → build
```

CI runs exactly: `npm run lint` → `npm test -- --no-watch --browsers=Chrome_Headless_NoSandbox` → `npm run build`.

## Run a single test

```bash
npx ng test --include='src/app/login.component.spec.ts'
npx ng test -- --grep="should create the app"
```

## Architecture

Entry: `src/main.ts` → `bootstrapApplication(App, appConfig)` → `src/app/app.ts` (root component) → `src/app/login.component.ts` (only feature component).

Routes file `src/app/app.routes.ts` is currently empty. `src/app/app.config.ts` provides `HttpClient` and `Router`.

## Style conventions

- ESLint flat config (`eslint.config.js`): components use `app` prefix (kebab-case selectors), directives use `app` prefix (camelCase).
- Prettier: 100 print width, single quotes, Angular parser for `.html`.
- 2-space indent, UTF-8, final newline (`.editorconfig`).
- Component schematics default to SCSS.

## Gotchas

- `vitest` is a devDependency but is **not configured or used** — all tests use Jasmine + Karma.
- `app.html` contains a full `<!doctype html>` wrapper, producing nested `<html>`/`<body>` tags (likely a bug).
- No Angular environment files exist; backend URL is hardcoded.
- Docker image pushes to **Quay.io** (`quay.io/jorvacode/status-viewer-app`), not Docker Hub.
- Karma uses Puppeteer's bundled Chromium with `--no-sandbox` for CI.
