# <Nombre de la funcionalidad>

| Campo        | Valor                                                   |
| ------------ | ------------------------------------------------------- |
| Feature      | `<kebab-case>`                                          |
| Estado       | `Draft` \| `Approved` \| `In Progress` \| `Implemented` |
| Fecha        | `YYYY-MM-DD`                                            |
| Autor        | `<nombre>`                                              |
| Specs afines | `<enlaces opcionales>`                                  |

> Estados: `Draft` (en redacción) -> `Approved` (lista para implementar) ->
> `In Progress` (implementando/verificando) -> `Implemented` (AC verificados).

## 1. Contexto y objetivo

- **Problema / necesidad:** <qué dolor resuelve y para quién>
- **Objetivo:** <resultado medible esperado>
- **En alcance:** <lista breve>
- **Fuera de alcance:** <lista explícita para evitar creep>

## 2. Requisitos funcionales

- **RF-1:** <comportamiento observable>
- **RF-2:** <comportamiento observable>
- **RF-3:** <...>

## 3. Contratos de datos e interfaces

### Modelos / DTOs

Ruta prevista: `src/app/features/<dominio>/models/<dominio>.models.ts`

```ts
export interface ExampleRequest {
  field: string;
}

export interface ExampleResponse {
  field: string;
}
```

### Servicios y tokens

- Servicio/ruta: `features/<dominio>/services/<nombre>.service.ts`
- Métodos públicos y firma Observable/Promise:
  - `method(payload: ExampleRequest): Observable<ExampleResponse>`
- Tokens usados: `API_BASE_URL`, `BROWSER_STORAGE` (u otros definidos en `core/`).

### Contratos HTTP

| Método | Endpoint (relativo a `API_BASE_URL`) | Request          | Response OK                   | Errores esperados |
| ------ | ------------------------------------ | ---------------- | ----------------------------- | ----------------- |
| POST   | `/example`                           | `ExampleRequest` | `200`/`201` `ExampleResponse` | `400`, `500`, `0` |

### Rutas

| URL        | Componente / feature                     | Guard     | Título     | Lazy                           |
| ---------- | ---------------------------------------- | --------- | ---------- | ------------------------------ |
| `/example` | `features/<dominio>/components/example/` | `<guard>` | `<título>` | `loadChildren`/`loadComponent` |

## 4. Casos borde y UX

- **Validaciones:** <campos obligatorios, formato, longitudes, mensajes exactos>
- **Estados:** carga (botón deshabilitado + spinner), éxito (`role="status"`),
  error (`role="alert"`), estado vacío si aplica.
- **Accesibilidad:** `<label for>` + `id`, `autocomplete`, foco/avisos accesibles,
  texto alternativo.
- **Bootstrap 5:** clases previstas (`form-control`, `btn btn-primary`, `alert`,
  `spinner-border`, ...) y SCSS propio mínimo.
- **Errores HTTP:** tratamiento esperado para `400`, `401`, `403`, `404`, `500`, `0`
  y cuerpo de error del backend.

## 5. Plan de archivos

| Acción    | Ruta                                                                   | Propósito                           |
| --------- | ---------------------------------------------------------------------- | ----------------------------------- |
| Crear     | `src/app/features/<dominio>/models/<dominio>.models.ts`                | Contratos                           |
| Crear     | `src/app/features/<dominio>/services/<nombre>.service.ts`              | Servicio                            |
| Crear     | `src/app/features/<dominio>/components/<nombre>/<nombre>.component.ts` | UI                                  |
| Modificar | `src/app/features/<dominio>/<dominio>.routes.ts`                       | Ruta lazy                           |
| Modificar | `src/app/app.routes.ts`                                                | `loadChildren` si es feature nueva  |
| Crear     | `src/app/features/<dominio>/testing/<dominio>-test-doubles.ts`         | Dobles/fixtures                     |
| Crear     | `.../<nombre>.component.spec.ts`                                       | Unitario                            |
| Crear     | `.../<nombre>.component.integration.spec.ts`                           | Integración                         |
| Modificar | `tsconfig.app.json` + `angular.json`                                   | Excluir `testing/` si es nueva ruta |

> Si se crea `features/<dominio>/testing/**`, añadirla a `exclude` en
> `tsconfig.app.json` y a `codeCoverageExclude` en `angular.json`.

## 6. Criterios de aceptación

Cada criterio debe ser verificable por tests y trazable a al menos un spec.

- **AC-1 (unitario):** Given <estado inicial>, When <acción>, Then <resultado observable>.
  - Cubierto por: `<ruta>.spec.ts` - `it('should ...')`
- **AC-2 (integración):** Given <flujo completo>, When <interacción real>, Then
  <URL/estado/storage/DOM esperados>.
  - Cubierto por: `<ruta>.integration.spec.ts` - `it('should ...')`
- **AC-3 (UX/error):** Given <error HTTP / entrada inválida>, When <envío>, Then
  <mensaje visible concreto, estado de loading correcto>.
  - Cubierto por: `<ruta>.spec.ts` - `it('should ...')`

## 7. Plan de pruebas

- **Unitarios (`*.spec.ts`):** <listado de casos y dependencias mockeadas con
  spies; sin `HttpTestingController` en unitarios de componente>.
- **Integración (`*.integration.spec.ts`):** <flujos completos con
  `RouterTestingHarness` (o `TestBed` + `Router` si se prueba la shell
  `AppComponent`), `HttpTestingController`, `InMemoryStorageAdapter` y
  `API_BASE_URL` de test>.
- **Cobertura:** <qué código/servicio debe quedar cubierto y qué se validará con
  `npm run test:coverage`>.

## 8. Decisiones y riesgos

- **Supuestos:** <...>
- **Alternativas descartadas:** <...>
- **Riesgos / dependencias externas:** <backend, contratos pendientes, ...>

## 9. Verificación

> Rellena esta sección durante `/verify-spec`.

- **Fecha:** `YYYY-MM-DD`
- **Lint:** `<resultado>`
- **Tests unitarios:** `<resultado>`
- **Tests integración:** `<resultado>`
- **Cobertura:** `<resumen>`
- **Build:** `<resultado y chunks lazy>`

| AC   | Estado (Cumple / No cumple / Parcial) | Tests que lo cubren | Evidencia |
| ---- | ------------------------------------- | ------------------- | --------- |
| AC-1 | <...>                                 | <...>               | <...>     |
