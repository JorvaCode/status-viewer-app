# AGENTS.md

## Project

Angular 22 single-page app (TypeScript 6, SCSS, Bootstrap 5). Single package — not a monorepo. Backend base URL is configured in `src/environments/` and injected through the `API_BASE_URL` token (`src/app/core/config/api-config.ts`); default is `http://localhost:8080/api`.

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
npx ng test --include='src/app/features/auth/components/login/login.component.spec.ts'
npx ng test -- --grep="should create the app"
```

## Architecture

Entry: `src/main.ts` → `bootstrapApplication(AppComponent, appConfig)` → `src/app/app.component.ts` (minimalist root shell with `<router-outlet>`).

Feature-based structure under `src/app/`:

- `core/`: singleton/transversal concerns (`config/`, `storage/`, reserved `interceptors/` and `layouts/`).
- `features/`: business domains (`auth/` and `home/`), each with `components/`, `services/`, `guards/`, `models/`, co-located tests and its own `<feature>.routes.ts`.
- `shared/`: business-agnostic reusable pieces (reserved `components/`, `directives/`, `pipes/`, `utils/`).
- Root: only `app.component.ts`, `app.config.ts`, `app.routes.ts` and their co-located specs.

`src/app/app.routes.ts` lazy-loads feature routes with `loadChildren` (`AUTH_ROUTES` for `/login` and `/register`; `HOME_ROUTES` for the guarded `/home`). `src/app/app.config.ts` provides `HttpClient` and `Router`. Path aliases `@app/*`, `@core/*`, `@features/*` and `@shared/*` are defined in `tsconfig.json`.

## Style conventions

- ESLint flat config (`eslint.config.js`): components use `app` prefix (kebab-case selectors), directives use `app` prefix (camelCase).
- Prettier: 100 print width, single quotes, Angular parser for `.html`.
- 2-space indent, UTF-8, final newline (`.editorconfig`).
- Component schematics default to SCSS.

## Gotchas

- `vitest` is a devDependency but is **not configured or used** — all tests use Jasmine + Karma.
- Environments live in `src/environments/` (outside `src/app/`); `angular.json` uses `fileReplacements` in the `development` configuration.
- Test helpers under `src/app/**/testing/**` are excluded from the app build and coverage instrumentation.
- Docker image pushes to **Quay.io** (`quay.io/jorvacode/status-viewer-app`), not Docker Hub.
- Karma uses Puppeteer's bundled Chromium with `--no-sandbox` for CI.
