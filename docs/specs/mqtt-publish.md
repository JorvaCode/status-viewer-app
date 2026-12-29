# Publicación de mensajes MQTT

| Campo        | Valor                                   |
| ------------ | --------------------------------------- |
| Feature      | `mqtt-publish`                          |
| Estado       | `Implemented`                           |
| Fecha        | `2026-12-21`                            |
| Autor        | Equipo status-viewer-app                |
| Specs afines | [`app-navigation`](./app-navigation.md) |

> Estados: `Draft` (en redacción) -> `Approved` (lista para implementar) ->
> `In Progress` (implementando/verificando) -> `Implemented` (AC verificados).

> Nota (2026-12-29): la navegación a `/mqtt` desde `HomeComponent` (RF-7 y
> AC-13) fue sustituida por [`app-navigation`](./app-navigation.md): el enlace
> `MQTT` vive ahora en la `NavbarComponent` global y `HomeComponent` es una
> portada con imagen. El resto de requisitos y criterios de esta spec siguen
> vigentes.

## 1. Contexto y objetivo

- **Problema / necesidad:** la aplicación no dispone de pantalla para publicar
  mensajes hacia el broker MQTT a través del backend. Los usuarios autenticados
  necesitan una UI sencilla para enviar un topic y un mensaje.
- **Objetivo:** añadir la feature `mqtt` con una pantalla protegida en `/mqtt`
  accesible desde el panel principal que envíe `POST /api/mqtt/publish` con
  `topic` y `message` como query params, muestre estados de carga/éxito/error y
  esté cubierta por tests unitarios e integración.
- **En alcance:**
  - Feature `src/app/features/mqtt/` (modelos, servicio, utilidad de errores,
    componente standalone, rutas lazy y dobles de test).
  - Ruta lazy `/mqtt` protegida con `authGuard` y título `Publicar mensaje MQTT`.
  - Enlace desde `HomeComponent` (`/home`) hacia `/mqtt`.
  - Formulario con `topic` (input texto) y `message` (textarea), validación,
    estado de carga, éxito y error con Bootstrap 5 y accesibilidad.
  - Interceptor funcional `authInterceptor` en `core/interceptors/` que adjunta
    `Authorization: Bearer <jwt>` a las peticiones a `API_BASE_URL` cuando hay
    sesión.
  - Tests unitarios puros (`*.spec.ts`) e integración (`*.integration.spec.ts`).
  - Exclusión de `src/app/features/mqtt/testing/**` del build y de la cobertura.
- **Fuera de alcance:**
  - Suscripción/recepción de mensajes MQTT, historial de envíos, gestión de
    topics del broker o configuración de conexión MQTT.
  - Cambios en el backend o en el contrato del controller `MqttTestController`.
  - Persistencia del topic/mensaje en storage o en base de datos.

## 2. Requisitos funcionales

- **RF-1:** la feature `mqtt` expone `MQTT_ROUTES` en
  `src/app/features/mqtt/mqtt.routes.ts` con la ruta `''` que renderiza
  `MqttPublishComponent`, título `Publicar mensaje MQTT` y `canActivate: [authGuard]`.
  `src/app/app.routes.ts` la carga de forma perezosa con `loadChildren` bajo el
  path `mqtt`.
- **RF-2:** el formulario muestra un input de texto para `topic` (id
  `mqtt-topic`) y un `<textarea>` para `message` (id `mqtt-message`), ambos con
  `<label for>` asociado, `autocomplete="off"` y `required`.
- **RF-3:** antes de llamar al servicio se validan los campos con estos mensajes
  exactos:
  - `topic` o `message` vacíos tras `trim`:
    `El topic y el mensaje son requeridos.`
  - `topic` con cualquier espacio en blanco (tras `trim`):
    `El topic no puede contener espacios.`
  - `message` con longitud superior a 500 caracteres tras `trim`:
    `El mensaje no puede superar los 500 caracteres.`
    Si hay error de validación no se llama al servicio, se muestra el error en una
    alerta con `role="alert"` y se limpia el mensaje de éxito.
- **RF-4:** al enviar un formulario válido se envía al servicio
  `PublishMqttRequest` con `topic` y `message` ya recortados (`trim`), se activa
  `isLoading`, se limpian los mensajes previos de error/éxito, el botón de envío
  queda deshabilitado y muestra un spinner con el texto `Enviando...`.
- **RF-5:** en caso de éxito (`200`), se muestra una alerta de éxito con
  `role="status"` y el texto `Mensaje MQTT enviado correctamente.`, se limpia
  `message`, se conserva `topic`, se vacía el error y se desactiva `isLoading`.
- **RF-6:** en caso de error se muestra el mensaje traducido por
  `getMqttErrorMessage()` en una alerta con `role="alert"`, se conservan los
  campos del formulario, se limpia el éxito y se desactiva `isLoading`.
- **RF-7:** `HomeComponent` muestra un enlace visible con texto
  `Publicar mensaje MQTT` que navega a `/mqtt` mediante `routerLink` y clases
  Bootstrap 5.
- **RF-8:** el servicio `MqttService` encapsula la llamada HTTP; ningún
  componente inyecta `HttpClient` ni construye URLs manualmente.
- **RF-9:** toda petición HTTP dirigida a `API_BASE_URL` con token almacenado
  incluye la cabecera `Authorization: Bearer <token>` mediante el interceptor
  funcional `authInterceptor`, registrado en `app.config.ts` con
  `provideHttpClient(withInterceptors([authInterceptor]))`. Sin token o fuera de
  `API_BASE_URL` no se añade la cabecera.

## 3. Contratos de datos e interfaces

### Modelos / DTOs

Ruta prevista: `src/app/features/mqtt/models/mqtt.models.ts`

```ts
export interface PublishMqttRequest {
  topic: string;
  message: string;
}
```

La interfaz de mensajes de error se declara junto a la utilidad pura en
`src/app/features/mqtt/utils/mqtt-error.ts` (patrón de `utils/auth-error.ts`):

```ts
export interface MqttErrorMessages {
  serverErrorFallback: string;
  defaultError: string;
}
```

### Servicios y tokens

- Servicio: `src/app/features/mqtt/services/mqtt.service.ts`
  - `@Injectable({ providedIn: 'root' })`
  - Inyección exclusiva con `private readonly ... = inject(...)`:
    `HttpClient` y `API_BASE_URL`.
  - Normaliza la base con `.replace(/\/+$/, '')`.
  - Método público:
    ```ts
    publish(request: PublishMqttRequest): Observable<string>
    ```
  - Construye la petición con `HttpParams` (`topic`, `message`), sin body JSON,
    con `responseType: 'text'`, y devuelve el texto de la respuesta.
- Utilidad pura: `src/app/features/mqtt/utils/mqtt-error.ts`
  - `getMqttErrorMessage(error: unknown, messages: MqttErrorMessages): string`
  - Reglas:
    - `HttpErrorResponse` con `status === 0`:
      `No se pudo conectar con el servidor. Inténtalo de nuevo.`
    - `HttpErrorResponse` con `status === 500`: si `error.error` es un `string` no
      vacío tras `trim`, devuelve ese texto (p. ej. `MQTT Error: ...`); si no,
      devuelve `messages.serverErrorFallback`.
    - Otro `HttpErrorResponse`: `Error del servidor (${status}). Inténtalo de nuevo.`
    - `Error` con `message` no vacío: devuelve su `message`.
    - Cualquier otro valor: `messages.defaultError`.
- Tokens usados: `API_BASE_URL` (`@core/config/api-config`). No se usa
  `BROWSER_STORAGE` en esta feature.
- Interceptor: `src/app/core/interceptors/auth.interceptor.ts`
  - `authInterceptor: HttpInterceptorFn` con `inject()` de `AuthService` y
    `API_BASE_URL`.
  - Si existe token y la URL empieza por `API_BASE_URL` normalizada, clona la
    petición con `Authorization: Bearer <token>`; en caso contrario delega sin
    cambios.

### Contratos HTTP

| Método | Endpoint (relativo a `API_BASE_URL`) | Request                                  | Response OK                          | Errores esperados                                             |
| ------ | ------------------------------------ | ---------------------------------------- | ------------------------------------ | ------------------------------------------------------------- |
| POST   | `/mqtt/publish`                      | Query params `topic` y `message` (texto) | `200 text/plain` `MQTT Message Sent` | `500 text/plain` `MQTT Error: <detalle>`, `0` red, otros HTTP |

- URL efectiva con la configuración por defecto:
  `POST http://localhost:8080/api/mqtt/publish?topic=<topic>&message=<message>`.
- El controller usa `@RequestParam`, por lo que **no** se envía body JSON.
- La respuesta se lee como texto plano (`responseType: 'text'`).

### Rutas

| URL     | Componente / feature                     | Guard       | Título                  | Lazy                           |
| ------- | ---------------------------------------- | ----------- | ----------------------- | ------------------------------ |
| `/mqtt` | `features/mqtt/components/mqtt-publish/` | `authGuard` | `Publicar mensaje MQTT` | `loadChildren` (`MQTT_ROUTES`) |

## 4. Casos borde y UX

- **Validaciones:** las tres reglas y mensajes exactos de RF-3. Los mensajes se
  calculan sobre `topic.trim()` y `message.trim()`; el `topic` enviado tampoco
  puede contener espacios intermedios.
- **Estados:**
  - Inicial: formulario visible, sin alertas, botón habilitado con texto `Enviar`.
  - Carga: botón deshabilitado, spinner `aria-hidden="true"` y texto `Enviando...`.
  - Éxito: `alert alert-success` con `role="status"` y texto
    `Mensaje MQTT enviado correctamente.`; `message` vacío y `topic` conservado.
  - Error: `alert alert-danger` con `role="alert"` y mensaje del backend o
    fallback; campos conservados.
- **Accesibilidad:**
  - `<label for="mqtt-topic">Topic</label>` + `<input id="mqtt-topic">`.
  - `<label for="mqtt-message">Mensaje</label>` + `<textarea id="mqtt-message">`.
  - `autocomplete="off"` en ambos campos, `required` y `novalidate` en el form.
  - `(submit)="onSubmit($event)"` con `event.preventDefault()`.
  - Alertas con `role="alert"` / `role="status"`.
- **Bootstrap 5:** preferir clases nativas (`container py-4`, `card shadow-sm`,
  `card-body`, `mb-3`, `form-label`, `form-control`, `btn btn-primary`,
  `btn-outline-primary`, `alert alert-success`, `alert alert-danger`,
  `spinner-border spinner-border-sm`, `mt-3`, etc.). SCSS propio mínimo para
  ajustes de layout.
- **Errores HTTP:**
  - `500` con `MQTT Error: Broker no disponible` -> se muestra exactamente
    `MQTT Error: Broker no disponible`.
  - `500` sin texto -> `Error interno del servidor. Inténtalo de nuevo más tarde.`
  - `0` -> `No se pudo conectar con el servidor. Inténtalo de nuevo.`
  - Otros (`400`, `401`, `403`, `404`, etc.) -> `Error del servidor (<status>). Inténtalo de nuevo.`
  - Error no HTTP -> `messages.defaultError`:
    `No se pudo enviar el mensaje MQTT. Inténtalo de nuevo.`

## 5. Plan de archivos

| Acción    | Ruta                                                                                       | Propósito                                              |
| --------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| Crear     | `src/app/features/mqtt/models/mqtt.models.ts`                                              | `PublishMqttRequest`                                   |
| Crear     | `src/app/features/mqtt/services/mqtt.service.ts`                                           | Servicio HTTP con `API_BASE_URL` y `HttpParams`        |
| Crear     | `src/app/features/mqtt/services/mqtt.service.spec.ts`                                      | Unitario del servicio con `HttpTestingController`      |
| Crear     | `src/app/features/mqtt/utils/mqtt-error.ts`                                                | `MqttErrorMessages` y `getMqttErrorMessage`            |
| Crear     | `src/app/features/mqtt/utils/mqtt-error.spec.ts`                                           | Unitario de la utilidad pura                           |
| Crear     | `src/app/features/mqtt/components/mqtt-publish/mqtt-publish.component.ts`                  | Componente standalone con Signals                      |
| Crear     | `src/app/features/mqtt/components/mqtt-publish/mqtt-publish.component.html`                | Formulario Bootstrap 5 accesible                       |
| Crear     | `src/app/features/mqtt/components/mqtt-publish/mqtt-publish.component.scss`                | Estilos mínimos de la pantalla                         |
| Crear     | `src/app/features/mqtt/components/mqtt-publish/mqtt-publish.component.spec.ts`             | Unitario del componente con spy de `MqttService`       |
| Crear     | `src/app/features/mqtt/components/mqtt-publish/mqtt-publish.component.integration.spec.ts` | Integración con `RouterTestingHarness` y HTTP mockeado |
| Crear     | `src/app/features/mqtt/mqtt.routes.ts`                                                     | `MQTT_ROUTES` lazy y protegida                         |
| Crear     | `src/app/features/mqtt/testing/mqtt-test-doubles.ts`                                       | `createMqttServiceSpy`, fixtures                       |
| Crear     | `src/app/core/interceptors/auth.interceptor.ts`                                            | Adjuntar `Authorization: Bearer <jwt>` a la API        |
| Crear     | `src/app/core/interceptors/auth.interceptor.spec.ts`                                       | Unitario del interceptor funcional                     |
| Modificar | `src/app/app.config.ts`                                                                    | Registrar `withInterceptors([authInterceptor])`        |
| Modificar | `src/app/app.routes.ts`                                                                    | Registrar `loadChildren` para `mqtt`                   |
| Modificar | `src/app/features/home/components/home/home.component.ts`                                  | Importar `RouterLink`                                  |
| Modificar | `src/app/features/home/components/home/home.component.html`                                | Enlace a `/mqtt`                                       |
| Modificar | `src/app/features/home/components/home/home.component.spec.ts`                             | Ajustar test unitario aislado con el nuevo enlace      |
| Modificar | `src/app/features/home/components/home/home.component.integration.spec.ts`                 | Verificar enlace/navegación desde `/home` a `/mqtt`    |
| Modificar | `tsconfig.app.json`                                                                        | Excluir `src/app/features/mqtt/testing/**` del build   |
| Modificar | `angular.json`                                                                             | Excluir `src/app/features/mqtt/testing/**` de coverage |

> Si se crea `src/app/features/mqtt/testing/**`, añadirla a `exclude` en
> `tsconfig.app.json` y a `codeCoverageExclude` en `angular.json`.

## 6. Criterios de aceptación

- **AC-1 (unitario servicio):** Given un `MqttService` con `API_BASE_URL` de
  test, When se llama `publish({ topic: 'status/test', message: 'hola mundo' })`,
  Then se hace `POST` a `${TEST_API_BASE_URL}/mqtt/publish` con query params
  `topic=status/test` y `message=hola mundo`, sin body JSON, y la respuesta de
  texto `MQTT Message Sent` se propaga al suscriptor.
  - Cubierto por: `mqtt.service.spec.ts` - `should POST topic and message as query params to /mqtt/publish with a text response`.
- **AC-2 (unitario utilidad):** Given `getMqttErrorMessage`, When se evalúan
  errores `500` con texto `MQTT Error: broker caído`, `500` vacío, `status 0`,
  `status 403`, un `Error` y un valor desconocido, Then devuelve respectivamente
  el texto del backend, `Error interno del servidor. Inténtalo de nuevo más tarde.`,
  `No se pudo conectar con el servidor. Inténtalo de nuevo.`,
  `Error del servidor (403). Inténtalo de nuevo.`, el mensaje del `Error` y el
  `defaultError`.
  - Cubierto por: `mqtt-error.spec.ts` - casos `should ...`.
- **AC-3 (unitario componente inicial):** Given `MqttPublishComponent` recién
  creado con `MqttService` mockeado, When se renderiza, Then existe el input
  `#mqtt-topic`, el textarea `#mqtt-message`, sus labels asociados, el botón
  `Enviar` habilitado y no hay alertas de error/éxito.
  - Cubierto por: `mqtt-publish.component.spec.ts` - `should render the topic input and message textarea with labels`.
- **AC-4 (unitario validación vacíos):** Given topic o message vacíos/espacios,
  When se envía el formulario, Then se muestra
  `El topic y el mensaje son requeridos.` con `role="alert"` y no se llama a
  `MqttService.publish`.
  - Cubierto por: `mqtt-publish.component.spec.ts` - `should validate required topic and message`.
- **AC-5 (unitario validación topic):** Given un topic con espacios internos
  (p. ej. `status test`), When se envía, Then se muestra
  `El topic no puede contener espacios.` y no se llama al servicio.
  - Cubierto por: `mqtt-publish.component.spec.ts` - `should reject topics containing whitespace`.
- **AC-6 (unitario validación longitud):** Given un `message` de 501 caracteres,
  When se envía, Then se muestra
  `El mensaje no puede superar los 500 caracteres.` y no se llama al servicio.
  - Cubierto por: `mqtt-publish.component.spec.ts` - `should reject messages longer than 500 characters`.
- **AC-7 (unitario carga y payload):** Given un formulario válido con espacios
  alrededor, When se envía y la respuesta es un `Subject` pendiente, Then el
  botón queda deshabilitado con texto `Enviando...`, `isLoading()` es `true` y
  `publish` fue llamado una vez con `{ topic, message }` recortados.
  - Cubierto por: `mqtt-publish.component.spec.ts` - `should show a loading state and send trimmed values`.
- **AC-8 (unitario éxito):** Given una respuesta de éxito del servicio, When se
  completa la petición, Then se muestra
  `Mensaje MQTT enviado correctamente.` con `role="status"`, se limpia `message`,
  se conserva `topic` y `isLoading()` vuelve a `false`.
  - Cubierto por: `mqtt-publish.component.spec.ts` - `should show success, clear message and keep topic`.
- **AC-9 (unitario error):** Given que el servicio falla con
  `HttpErrorResponse(500, body 'MQTT Error: broker caído')`, When se completa el
  envío, Then se muestra ese texto con `role="alert"`, se conservan `topic` y
  `message` y `isLoading()` vuelve a `false`.
  - Cubierto por: `mqtt-publish.component.spec.ts` - `should show the backend error and keep the form values`.
- **AC-10 (integración guard):** Given un usuario no autenticado, When navega a
  `/mqtt`, Then es redirigido a `/login` y no se renderiza `MqttPublishComponent`.
  - Cubierto por: `mqtt-publish.component.integration.spec.ts` - `should redirect unauthenticated users to login`.
- **AC-11 (integración envío exitoso):** Given un usuario autenticado con storage
  en memoria, When navega a `/mqtt`, rellena topic `status/test` y mensaje
  `hola mundo` y envía el formulario, Then `HttpTestingController` captura un
  `POST` a `${TEST_API_BASE_URL}/mqtt/publish` con query params `topic=status/test`
  y `message=hola mundo`; al hacer `flush('MQTT Message Sent')` se muestra la
  alerta de éxito, se conserva el topic, se limpia el mensaje y el botón vuelve a
  estar habilitado.
  - Cubierto por: `mqtt-publish.component.integration.spec.ts` - `should publish a message and show success feedback`.
- **AC-12 (integración error backend):** Given un usuario autenticado en `/mqtt`,
  When envía un formulario válido y el backend responde `500` con texto plano
  `MQTT Error: broker caído`, Then permanece en `/mqtt`, muestra el texto en
  `[role="alert"]`, conserva los campos y no escribe nada en storage.
  - Cubierto por: `mqtt-publish.component.integration.spec.ts` - `should show backend errors without leaving the page`.
- **AC-13 (integración navegación home):** Given un usuario autenticado en
  `/home`, When se renderiza la página, Then existe un enlace
  `a[routerLink="/mqtt"]` con texto `Publicar mensaje MQTT` y al hacer click
  navega a `/mqtt` renderizando el formulario de publicación.
  - Cubierto por: `home.component.integration.spec.ts` - `should navigate to the MQTT publish page from home`.
- **AC-14 (build lazy):** When se ejecuta `npm run build`, Then el build termina
  sin errores y genera un chunk lazy para las rutas de `mqtt` (p. ej.
  `mqtt-routes`).
  - Cubierto por: verificación de build en `/verify-spec`.
- **AC-15 (unitario interceptor + integración autenticación):** Given un usuario
  autenticado con token `token-123` en storage, When se envía un mensaje MQTT,
  Then la petición `POST` incluye `Authorization: Bearer token-123`; sin token o
  hacia URLs fuera de `API_BASE_URL` no se añade la cabecera.
  - Cubierto por: `auth.interceptor.spec.ts` - `should attach the Bearer token to API requests when a session exists`, `should not add Authorization when there is no token`, `should not add Authorization to requests outside the configured API base URL`; y `mqtt-publish.component.integration.spec.ts` - `should publish a message and show success feedback`.

## 7. Plan de pruebas

- **Unitarios (`*.spec.ts`):**
  - `mqtt.service.spec.ts`: contrato HTTP del método `publish` con
    `HttpTestingController`, `API_BASE_URL` de test y `afterEach(httpTesting.verify)`.
  - `mqtt-error.spec.ts`: tabla de casos de `getMqttErrorMessage` (500 con y sin
    texto, 0, otros status, `Error`, desconocido).
  - `mqtt-publish.component.spec.ts`: spy de `MqttService` mediante
    `createMqttServiceSpy()` de `testing/mqtt-test-doubles.ts`; sin
    `HttpTestingController` en este unitario. Cubre render inicial, validaciones,
    loading/payload, éxito y error.
  - `home.component.spec.ts`: mantener el unitario aislado (si el `RouterLink`
    requiere ajuste de providers/override, hacerlo sin romper los tests
    existentes).
- **Integración (`*.integration.spec.ts`):**
  - `mqtt-publish.component.integration.spec.ts`: `RouterTestingHarness` con
    `provideRouter(routes)`, `provideLocationMocks()`, `provideHttpClient()`,
    `provideHttpClientTesting()`, `BROWSER_STORAGE` -> `InMemoryStorageAdapter` y
    `API_BASE_URL` -> `TEST_API_BASE_URL`; cubre guard, envío exitoso con
    `HttpTestingController` y error 500; `afterEach` con `httpTesting.verify()`.
  - `home.component.integration.spec.ts`: añadir navegación autenticada desde el
    enlace de home a `/mqtt`.
- **Cobertura:** `mqtt.service.ts`, `mqtt-error.ts` y
  `mqtt-publish.component.ts` cubiertos por sus unitarios; flujos críticos y
  guard cubiertos por integración. Validar con `npm run test:coverage` que no
  aparezcan regresiones en los porcentajes totales y que `testing/**` siga
  excluido.

## 8. Decisiones y riesgos

- **Supuestos:**
  - El backend expone `POST /api/mqtt/publish` y `API_BASE_URL` ya incluye `/api`
    (`http://localhost:8080/api` por defecto).
  - El backend devuelve texto plano tanto en éxito como en error 500.
  - El broker MQTT está gestionado por el backend; Angular no se conecta
    directamente al broker.
- **Alternativas descartadas:**
  - Enviar `topic` y `message` como JSON en el body: incompatible con
    `@RequestParam` del controller.
  - Usar `responseType: 'json'`: el endpoint devuelve texto plano.
  - Añadir interceptor de auth: inicialmente descartado por no existir en el
    proyecto; finalmente incorporado (`RF-9`, `AC-15`) al comprobar que el
    backend exige JWT en `/api/mqtt/publish` y devolvía `401`.
- **Riesgos / dependencias externas:**
  - La disponibilidad del broker depende del backend; si falla, el error se
    muestra tal cual llega en el 500.
  - El backend protege `/api/mqtt/publish` con `JwtAuthenticationFilter` y exige
    `Authorization: Bearer <jwt>`; si el token caduca o es inválido el backend
    responde `401` y la UI muestra `Error del servidor (401). Inténtalo de nuevo.`.
  - La validación de `topic` solo rechaza espacios (según requisito); no valida
    wildcards MQTT (`#`, `+`) ni longitud máxima del topic.
  - El límite de 500 caracteres del mensaje es una validación de UI; el backend
    no lo impone en el controller.

## 9. Verificación

- **Fecha:** `2026-12-22`
- **Lint:** `npm run lint` — OK (`All files pass linting.`).
- **Tests unitarios:** `npm run test:unit` — 73/73 success.
- **Tests integración:** `npm run test:integration` — 14/14 success.
- **Cobertura unitaria:** `npm run test:coverage:unit` — Statements 100%
  (214/214), Branches 100% (60/60), Functions 100% (38/38), Lines 100%
  (206/206).
- **Cobertura total:** `npm run test:coverage` — Statements 100% (224/224),
  Branches 100% (60/60), Functions 100% (44/44), Lines 100% (213/213).
  Incluye el interceptor funcional `authInterceptor` en `core/interceptors/`.
  `src/app/features/mqtt/testing/**` excluido en `tsconfig.app.json` y
  `angular.json`.
- **Refuerzo de cobertura:** se añadieron dos unitarios para cerrar el 100%:
  `mqtt-publish.component.spec.ts` › `should prevent the default submit event and publish the form values`
  (cubre `onSubmit()`: `preventDefault()` + delegación en `publish()`) y
  `auth-error.spec.ts` › `should fall back when the 400 object body has neither message nor error`
  (cubre el tercer operando `body.message ?? body.error ?? messages.badRequestFallback`).
- **Build:** `npm run build` — OK; chunks lazy `auth-routes` (12.00 kB),
  `mqtt-routes` (3.92 kB) y `home-routes` (2.67 kB).

| AC    | Estado | Tests que lo cubren                                                                                            | Evidencia                                                                                                                                                               |
| ----- | ------ | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1  | Cumple | `mqtt.service.spec.ts` › `should POST topic and message as query params to /mqtt/publish with a text response` | Verifica `POST`, URL, `params.get('topic')`/`message`, `body` nulo, `responseType: 'text'` y propagación de `MQTT Message Sent`.                                        |
| AC-2  | Cumple | `mqtt-error.spec.ts` › casos `should ...`                                                                      | Cubre 500 con texto, 500 vacío/espacios, status 0, status 403, `Error` y valores desconocidos con los mensajes exactos.                                                 |
| AC-3  | Cumple | `mqtt-publish.component.spec.ts` › `should render the topic input and message textarea with labels`            | Comprueba `#mqtt-topic`, `#mqtt-message`, labels, `required`, `autocomplete="off"`, `novalidate`, botón `Enviar` habilitado y ausencia de alertas.                      |
| AC-4  | Cumple | `mqtt-publish.component.spec.ts` › `should validate required topic and message`                                | Prueba `message` vacío con topic válido y `topic` vacío con mensaje válido; muestra `El topic y el mensaje son requeridos.` en `[role="alert"]` y no llama al servicio. |
| AC-5  | Cumple | `mqtt-publish.component.spec.ts` › `should reject topics containing whitespace`                                | Con `status test` muestra `El topic no puede contener espacios.` en `[role="alert"]` y no llama al servicio.                                                            |
| AC-6  | Cumple | `mqtt-publish.component.spec.ts` › `should reject messages longer than 500 characters`                         | Con 501 caracteres muestra `El mensaje no puede superar los 500 caracteres.` en `[role="alert"]` y no llama al servicio.                                                |
| AC-7  | Cumple | `mqtt-publish.component.spec.ts` › `should show a loading state and send trimmed values`                       | Con `Subject` pendiente verifica botón deshabilitado, texto `Enviando...`, spinner `aria-hidden="true"`, `isLoading()` true y llamada única con valores `trim`.         |
| AC-8  | Cumple | `mqtt-publish.component.spec.ts` › `should show success, clear message and keep topic`                         | Verifica `[role="status"]` con `Mensaje MQTT enviado correctamente.`, `message` vacío, `topic` conservado, error vacío e `isLoading()` false.                           |
| AC-9  | Cumple | `mqtt-publish.component.spec.ts` › `should show the backend error and keep the form values`                    | Ante 500 con `MQTT Error: broker caído` muestra el texto en `[role="alert"]`, conserva ambos campos, limpia éxito e `isLoading()` false.                                |
| AC-10 | Cumple | `mqtt-publish.component.integration.spec.ts` › `should redirect unauthenticated users to login`                | Usuario sin sesión en `/mqtt` termina en `/login`, sin renderizar `MqttPublishComponent` y mostrando `Iniciar sesión`.                                                  |
| AC-11 | Cumple | `mqtt-publish.component.integration.spec.ts` › `should publish a message and show success feedback`            | Flujo real con `RouterTestingHarness`: captura `POST` con query params, `flush('MQTT Message Sent')`, muestra éxito, conserva topic, limpia mensaje y habilita botón.   |
| AC-12 | Cumple | `mqtt-publish.component.integration.spec.ts` › `should show backend errors without leaving the page`           | Ante 500 texto plano permanece en `/mqtt`, muestra el texto en `[role="alert"]`, conserva campos y no modifica storage.                                                 |
| AC-13 | Cumple | `home.component.integration.spec.ts` › `should navigate to the MQTT publish page from home`                    | Usuario autenticado en `/home` encuentra `a[routerLink="/mqtt"]` con texto `Publicar mensaje MQTT`; al hacer click navega a `/mqtt` y renderiza el formulario.          |
| AC-14 | Cumple | Verificación de build (`/verify-spec`)                                                                         | `npm run build` termina sin errores y genera el chunk lazy `mqtt-routes` (3.92 kB).                                                                                     |
| AC-15 | Cumple | `auth.interceptor.spec.ts` › casos `should ...`; `mqtt-publish.component.integration.spec.ts` › éxito          | El interceptor añade `Authorization: Bearer token-123` solo a URLs de `API_BASE_URL` con sesión; la integración verifica la cabecera en el `POST /mqtt/publish`.        |
