# AGENTS.md

## Project

Angular 22 single-page app (TypeScript 6, SCSS, Bootstrap 5). Single package — not a monorepo. Backend base URL is configured in `src/environments/` and injected through the `API_BASE_URL` token (`src/app/core/config/api-config.ts`); default is `http://localhost:8080/api`.

## Commands

```bash
npm install          # install deps (npm 11.18.0, uses package-lock.json)
npm start            # dev server at http://localhost:4200/
npm run build        # production build → dist/status-viewer-app/
npm run lint         # ESLint via angular-eslint (src/**/*.ts, src/**/*.html)
npm test             # full Jasmine suite in ChromeHeadless (single run, no watch)
npm run test:unit    # pure unit specs (*.spec.ts, excludes *.integration.spec.ts)
npm run test:integration # integration specs (*.integration.spec.ts)
npm run test:coverage # full suite + coverage/total summary and HTML report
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

Entry: `src/main.ts` → `bootstrapApplication(AppComponent, appConfig)` → `src/app/app.component.ts` (root shell with global `<app-navbar>` and `<router-outlet>`).

Feature-based structure under `src/app/`:

- `core/`: singleton/transversal concerns (`config/`, `interceptors/`, `storage/`, `layouts/navbar/` with the global Bootstrap navbar). `interceptors/auth.interceptor.ts` adds `Authorization: Bearer <token>` to requests targeting `API_BASE_URL`.
- `features/`: business domains (`auth/`, `home/` and `mqtt/`), each with its own `<feature>.routes.ts`, standalone components, co-located tests and the domain folders it needs (`services/`, `guards/`, `models/`, `utils/`, `testing/`). `HomeComponent` is presentational and displays `/images/iot-lab.svg` (asset in `public/images/`); reactive session state (`isLoggedIn`, `currentUser`) lives in `AuthService`.
- `shared/`: business-agnostic reusable pieces (reserved `components/`, `directives/`, `pipes/`, `utils/`).
- Root: only `app.component.ts`, `app.config.ts`, `app.routes.ts` and their co-located specs.

`src/app/app.routes.ts` lazy-loads feature routes with `loadChildren` (`AUTH_ROUTES` for `/login` and `/register`; `HOME_ROUTES` for the guarded `/home`; `MQTT_ROUTES` for the guarded `/mqtt`). `src/app/app.config.ts` provides `HttpClient` with the functional `authInterceptor` (`withInterceptors([authInterceptor])`) and `Router`. Path aliases `@app/*`, `@core/*`, `@features/*` and `@shared/*` are defined in `tsconfig.json`.

## OpenCode skills and SDD workflow

Project skills live in `.opencode/skills/<id>/SKILL.md` (uppercase `SKILL.md` is required for native discovery):

- `angular-component` — standalone components, Signals, accessibility, Bootstrap 5.
- `angular-service` — services, SOLID, `inject()`, tokens (`API_BASE_URL`, `BROWSER_STORAGE`), typed models, HTTP errors.
- `angular-routing-guards` — lazy feature routes, functional guards and interceptors.
- `angular-testing` — pure unit specs (`*.spec.ts`) vs integration specs (`*.integration.spec.ts`), doubles and coverage.
- `sdd-workflow` — Spec-Driven Development methodology and spec structure.
- `git-conventional-commit` — Conventional Commits messages.

SDD commands live in `.opencode/commands/`:

- `/spec-feature <requisito>` — create `docs/specs/<feature>.md` from `docs/sdd/SPEC_TEMPLATE.md`; asks clarifying questions before coding.
- `/implement-spec docs/specs/<feature>.md` — implement an approved spec applying the Angular skills above.
- `/verify-spec docs/specs/<feature>.md` — verify AC against unit/integration tests, run lint/tests/coverage/build and report compliance.

Workflow: Idea → `/spec-feature` → review/approve spec (`Approved`) → `/implement-spec` → `/verify-spec` → commit with `git-conventional-commit`. Templates and the developer guide are in `docs/sdd/SPEC_TEMPLATE.md` and `docs/sdd/WORKFLOW.md`; specs are versioned in `docs/specs/`.

## Style conventions

- ESLint flat config (`eslint.config.js`): components use `app` prefix (kebab-case selectors), directives use `app` prefix (camelCase).
- Prettier: 100 print width, single quotes, Angular parser for `.html`.
- 2-space indent, UTF-8, final newline (`.editorconfig`).
- Component schematics default to SCSS.

## Gotchas

- `vitest` is a devDependency but is **not configured or used** — all tests use Jasmine + Karma.
- Environments live in `src/environments/` (outside `src/app/`); `angular.json` uses `fileReplacements` in the `development` configuration.
- Test helpers under `src/app/**/testing/**` are excluded from the app build and coverage instrumentation.
- The backend requires JWT on `/api/mqtt/publish`; `authInterceptor` only attaches `Authorization: Bearer <token>` to `API_BASE_URL` requests when a token exists in storage.
- Docker image pushes to **Quay.io** (`quay.io/jorvacode/status-viewer-app`), not Docker Hub.
- Navbar menus use Angular Signals and Bootstrap CSS only; `bootstrap.bundle.min.js` is not loaded, so the user dropdown does not close on outside click or `Escape`.
- Karma uses Puppeteer's bundled Chromium with `--no-sandbox` for CI.
