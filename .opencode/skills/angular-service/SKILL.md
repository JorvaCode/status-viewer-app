---
name: angular-service
description: Implementa servicios, modelos/DTOs, tokens de inyección y utilidades de dominio con SOLID en core/ y features/. Actívala al crear o modificar servicios, modelos, tokens, adaptadores de infraestructura, manejo de errores HTTP o lógica de estado.
---

# Angular Service (Servicios, Estado y SOLID)

## Cuándo usarla

- Crear o modificar servicios en `src/app/features/<dominio>/services/`.
- Definir modelos/DTOs en `src/app/features/<dominio>/models/<dominio>.models.ts`.
- Añadir tokens, adaptadores o utilidades transversales en `src/app/core/` y
  funciones puras en `src/app/features/<dominio>/utils/`.

## Reglas de inyección y estructura

- Inyección **exclusivamente** con propiedad privada de solo lectura:
  ```ts
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL).replace(/\/+$/, '');
  private readonly storage = inject(BROWSER_STORAGE);
  ```
  No uses parámetros de constructor.
- Servicios de dominio: `@Injectable({ providedIn: 'root' })` salvo necesidad
  real de alcance de componente.
- Ubicación de modelos: interfaces y tipos en `models/<dominio>.models.ts`
  (patrón `models/auth.models.ts`: `AuthUser`, `AuthResponse`, `RegisterRequest`).
- Ubicación de utilidades puras: `utils/<dominio>-<proposito>.ts`
  (patrón `utils/auth-error.ts` -> `getAuthErrorMessage`).

## SOLID e inversión de dependencias

- **SRP:** el servicio coordina su dominio (HTTP + estado de sesión/dominio);
  los componentes solo consumen su API. Los mapeos de errores o validaciones
  viven en funciones puras separadas.
- **DIP:** depende de abstracciones e `InjectionToken`, nunca de implementaciones
  concretas del entorno:
  - URL base: inyecta `API_BASE_URL` (`@core/config/api-config`) y construye
    `${this.apiBaseUrl}/recurso`. Nunca escribas `http://localhost:8080` ni una URL
    fija en un servicio o componente.
  - Persistencia: inyecta `BROWSER_STORAGE` y tipa contra la interfaz
    `StorageAdapter` (`@core/storage/storage-adapter`). Nunca uses `localStorage`
    directamente.
  - Si necesitas otro recurso externo, crea un token en `core/config/` con
    `new InjectionToken<T>('NOMBRE', { providedIn: 'root', factory: () => ... })`
    y testéalo como `api-config.spec.ts`.
- **OCP/ISP:** interfaces pequeñas y orientadas al consumidor; amplía un
  contrato o utilidad en lugar de duplicarlo.

## Tipado estricto de modelos y DTOs

- Declara interfaces explícitas para request/response (`RegisterRequest`,
  `AuthResponse`). No uses `any`; cuando el dato sea desconocido usa `unknown` y
  estrecha el tipo.
- Campos opcionales reales con `?`; no inventes campos obligatorios que el backend
  no garantiza.
- Centraliza claves de storage en constantes privadas del servicio (`TOKEN_KEY`,
  `USER_KEY`).
- Parseo seguro de JSON en storage con `try/catch` que devuelva `null` si está
  corrupto.

## HTTP y manejo de errores

- Todo `HttpClient` vive en servicios, nunca en componentes.
- Métodos HTTP tipados que devuelven `Observable<T>`:
  ```ts
  login(username: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiBaseUrl}/auth/login`, { username, password });
  }
  ```
- Normaliza la base con `.replace(/\/+$/, '')` para evitar dobles barras.
- Errores HTTP: no los captures y silencies sin criterio. Sigue el patrón
  `getAuthErrorMessage(error, messages)` para traducir `HttpErrorResponse`
  (`status 0`, `400` con cuerpo `string` u objeto, `500`, resto) y mensajes
  fallback de la feature. Los mensajes de UI se pasan desde el componente o se
  definen junto a la feature; la utilidad pura recibe los fallbacks.
- Si el servicio persiste sesión, devuelve valores explícitos y limpiables
  (`saveSession`, `getToken`, `getUser`, `isAuthenticated`, `clearSession`).
- Mantén compatibilidad SSR: no accedas a `window`/`document` sin guardas
  (el patrón `BrowserStorageAdapter` degrada de forma segura).

## Helpers de test y build

- Si creas `src/app/features/<dominio>/testing/**` con dobles/fixtures, añade la
  ruta a `exclude` en `tsconfig.app.json` y a `codeCoverageExclude` en
  `angular.json` (ya existen para `core/storage/testing/**` y
  `features/auth/testing/**`).
- Cambios en modelos o servicios suelen requerir actualizar
  `testing/<dominio>-test-doubles.ts`.

## Checklist antes de terminar

1. Solo `inject()` con propiedades `private readonly`.
2. Sin URLs, `localStorage` ni detalles del navegador en el dominio.
3. Modelos/DTOs tipados y exportados; sin `any`.
4. Errores HTTP mapeados a mensajes claros mediante utilidad pura.
5. Tests según `angular-testing`: unitario del servicio y, si aplica, integración.
