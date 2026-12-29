---
name: angular-testing
description: Escribe y revisa tests unitarios puros (*.spec.ts), de integración (*.integration.spec.ts), dobles de test y cobertura con Jasmine/Karma en este proyecto Angular. Actívala al crear tests, corregir suites o validar cobertura.
---

# Angular Testing (Unitario Puro + Integración)

## Runner y comandos

- **Runner real:** Jasmine + Karma con Chromium de Puppeteer (`karma.conf.js`).
  `vitest` está en devDependencies pero **no se usa**; no lo configures ni lo invoques.
- Specs co-ubicados junto al archivo fuente:
  - Unitarios: `<archivo>.spec.ts`
  - Integración: `<archivo>.integration.spec.ts`
- Comandos:
  ```bash
  npm test                          # suite completa (unit + integración)
  npm run test:unit                 # solo unitarios (excluye *.integration.spec.ts)
  npm run test:integration          # solo integración (incluye *.integration.spec.ts)
  npm run test:coverage             # suite completa + coverage/total
  npm run test:coverage:unit        # unitarios + coverage/unit
  npm run test:coverage:integration # integración + coverage/integration
  ```
- Un solo spec:
  ```bash
  npx ng test --include='src/app/features/auth/components/login/login.component.spec.ts'
  ```
- CI: `npm test -- --no-watch --browsers=Chrome_Headless_NoSandbox`.
- Cobertura: reportes HTML + `text-summary` en `coverage/{total,unit,integration}/index.html`.
  Los helpers de `src/app/**/testing/**` están excluidos de la instrumentación.

## Separación estricta

### Unitarios (`*.spec.ts`)

- Aíslan **una sola pieza**. Nunca levantan el router real ni la cadena completa.
- **Componentes:** proveen spies de Jasmine para todas las dependencias
  (`AuthService`, `Router`) usando los dobles de `features/<dominio>/testing/`
  (patrón `createAuthServiceSpy()`, `createRouterSpy()`). Simulan respuestas con
  `of(...)`, `Subject` y `throwError(...)`.
  - **Prohibido `HttpTestingController` en el unitario de un componente** y
    prohibido `RouterTestingHarness`.
  - Ejecuta `TestBed.createComponent`, `fixture.detectChanges()` y comprueba estado
    y DOM con `fixture.nativeElement` (`querySelector('[role="alert"]')`).
  - Si necesitas aislar la plantilla, usa `overrideComponent` como en
    `login.component.spec.ts`.
- **Servicios:** el unitario del servicio sí puede usar `HttpTestingController`
  para verificar el contrato HTTP (`method`, URL y `body`) junto con
  `InMemoryStorageAdapter` y `{ provide: API_BASE_URL, useValue: TEST_API_BASE_URL }`.
  Ese es el borde externo de la unidad.
- **Guards y utilidades:** el guard se prueba con spies y
  `TestBed.runInInjectionContext`; las utilidades puras (p. ej. `getAuthErrorMessage`)
  se prueban directamente como funciones.
- **Dobles y fixtures:** viven en `src/app/features/<dominio>/testing/` (patrón
  `auth-test-doubles.ts`: `createAuthServiceSpy`, `createAuthResponse`,
  `AUTH_USER_FIXTURE`, `TEST_API_BASE_URL`). Storage en memoria:
  `@core/storage/testing/in-memory-storage`.
- Si añades una carpeta `testing/` a una feature nueva, añádela a `exclude` en
  `tsconfig.app.json` y a `codeCoverageExclude` en `angular.json`.

### Integración (`*.integration.spec.ts`)

- Flujo real completo: Componente -> Servicio -> HTTP interceptado -> Storage ->
  Router -> Guard, usando `RouterTestingHarness` (salvo que se pruebe la shell
  `AppComponent`, que se monta con `TestBed.createComponent(AppComponent)` +
  `Router.navigateByUrl` porque el harness no renderiza la shell).
- Proveedores típicos (ver `login.component.integration.spec.ts`):
  ```ts
  storage = new InMemoryStorageAdapter();
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      provideLocationMocks(),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: BROWSER_STORAGE, useValue: storage },
      { provide: API_BASE_URL, useValue: TEST_API_BASE_URL },
    ],
  });
  harness = await RouterTestingHarness.create();
  ```
- **Solo se mockean fronteras externas:** red con `HttpTestingController`
  (`expectOne(url)`, `flush(...)`) y almacenamiento/URL base con los proveedores
  de test. No sustituyas el servicio real ni el componente real.
- Interactúa con el DOM del harness (`harness.routeNativeElement`), dispara
  `input`, `submit`, `click` y luego `await harness.fixture.whenStable()` +
  `harness.detectChanges()`.
- Verifica efectos completos: URL final (`router.url`), storage (`storage.getItem`),
  sesión (`authService.getToken()`) y texto renderizado.

## Limpieza y determinismo

- Crea un `InMemoryStorageAdapter` nuevo en cada `beforeEach`; nunca uses el
  `localStorage` global en tests.
- En tests HTTP usa siempre `afterEach(() => httpTesting.verify())`.
- Completa todos los `Subject` pendientes y no compartas estado mutable entre tests.
- Espera la estabilización (`whenStable()`) tras navegación o respuestas HTTP.
- Nombres descriptivos: `it('should ...', ...)`; estructura Arrange-Act-Assert.
- Reutiliza fixtures y factories en lugar de duplicar objetos de prueba.

## Checklist antes de terminar

1. Unitarios aislados con spies; cero `HttpTestingController` en unitarios de componente.
2. Integración con piezas reales y solo fronteras externas mockeadas.
3. `afterEach` con `httpTesting.verify()` donde haya HTTP.
4. Todos los AC de la spec (`docs/specs/<feature>.md`) cubiertos por al menos un test.
5. `npm run lint`, `npm run test:unit`, `npm run test:integration` y
   `npm run test:coverage` en verde, y `npm run build` sin errores.
