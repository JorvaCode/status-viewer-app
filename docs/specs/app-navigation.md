# Menú de navegación de la aplicación y portada IoT

| Campo        | Valor                               |
| ------------ | ----------------------------------- |
| Feature      | `app-navigation`                    |
| Estado       | `Implemented`                       |
| Fecha        | `2026-12-22`                        |
| Autor        | Equipo status-viewer-app            |
| Specs afines | [`mqtt-publish`](./mqtt-publish.md) |

> Estados: `Draft` (en redacción) -> `Approved` (lista para implementar) ->
> `In Progress` (implementando/verificando) -> `Implemented` (AC verificados).

## 1. Contexto y objetivo

- **Problema / necesidad:** la aplicación no tiene una barra de navegación
  persistente. `HomeComponent` concentra la información de sesión, el logout y
  el enlace a MQTT, y no existe acceso directo a Home/MQTT ni un indicador de
  sesión en todas las pantallas. Además, la portada actual no muestra la imagen
  del laboratorio IoT solicitada.
- **Objetivo:** añadir una barra superior Bootstrap clásica
  (`.navbar.navbar-expand-lg`) visible en todas las rutas, con navegación a Home
  y MQTT, login que cambia a nombre de usuario con desplegable de cierre de
  sesión, comportamiento responsive con botón hamburguesa, y una portada `/home`
  consistente en una imagen local de un laboratorio IoT.
- **En alcance:**
  - Componente standalone `NavbarComponent` en `src/app/core/layouts/navbar/`
    renderizado por `AppComponent` sobre `<router-outlet>` en todas las rutas.
  - Barra Bootstrap 5: marca `Status Viewer`, enlaces `Home` (`/home`) y `MQTT`
    (`/mqtt`), botón hamburguesa accesible y menú colapsable en viewports
    inferiores a `lg` (992 px).
  - Zona derecha: enlace `Iniciar sesión` (`/login`) sin sesión; nombre de
    usuario con desplegable `Cerrar sesión` con sesión.
  - Estado reactivo de sesión con Signals en `AuthService` para que la navbar se
    actualice tras login/registro/logout sin recargar la página.
  - Portada `/home` con la imagen SVG local `/images/iot-lab.svg`, texto
    alternativo accesible y sin los datos de sesión/JWT ni botones actuales.
  - Assets en `public/images/iot-lab.svg`.
  - Tests unitarios puros e integración, manteniendo cobertura unitaria y total
    al 100 % en statements, branches, functions y lines.
- **Fuera de alcance:**
  - Nuevos endpoints HTTP, cambios en backend o en el contrato de autenticación.
  - Persistencia de menús, preferencias de UI o tema oscuro/claro.
  - Cierre del desplegable de usuario por click fuera o tecla `Escape`
    (mejora futura; Bootstrap JS no está cargado).
  - Página o ruta `/menu`: la navbar es un layout global, no una ruta.
  - Sustitución de Bootstrap CSS por otra librería o incorporación de
    `bootstrap.bundle.min.js`.
  - Cambios en login, registro, MQTT, guards, interceptor o almacenamiento más
    allá de exponer el estado reactivo de sesión en `AuthService`.

## 2. Requisitos funcionales

- **RF-1:** `NavbarComponent` es standalone, se ubica en
  `src/app/core/layouts/navbar/` y `AppComponent` lo renderiza antes de
  `<router-outlet>` en todas las rutas (`/`, `/login`, `/register`, `/home`,
  `/mqtt` y redirects).
- **RF-2:** la estructura usa Bootstrap 5 clásica:
  `<nav class="navbar navbar-expand-lg navbar-dark bg-dark" aria-label="Navegación principal">`
  con `.container-fluid`, marca `.navbar-brand` con texto `Status Viewer` que
  enlaza a `/home`, botón `.navbar-toggler` y
  `<div id="main-navbar" class="collapse navbar-collapse">`.
- **RF-3:** la marca `Status Viewer` siempre apunta a `/home`; sin sesión, el
  click en la marca es redirigido a `/login` por `authGuard`.
- **RF-4:** la barra muestra a la izquierda los enlaces `Home` (`/home`) y `MQTT`
  (`/mqtt`) con clases `nav-link` y `routerLinkActive="active"`, y
  `ariaCurrentWhenActive="page"`. Ambos enlaces se muestran siempre, haya o no
  sesión; sin sesión el click es redirigido a `/login` por `authGuard`.
- **RF-5:** el botón hamburguesa `.navbar-toggler` tiene
  `type="button"`, `aria-label="Abrir menú de navegación"`,
  `aria-controls="main-navbar"` y `[attr.aria-expanded]="isMenuOpen()"`. Al
  pulsarlo alterna el signal `isMenuOpen` y el contenedor `#main-navbar` recibe
  la clase `show` cuando está abierto. Pulsar un enlace de navegación, la marca o
  `Cerrar sesión` cierra el menú y el desplegable de usuario.
- **RF-6:** la barra muestra a la derecha:
  - Sin sesión (`isLoggedIn() === false`): enlace `Iniciar sesión` con
    `routerLink="/login"` y clases `nav-link`.
  - Con sesión (`isLoggedIn() === true`): botón desplegable
    `.nav-link.dropdown-toggle` con el nombre de usuario y
    `aria-haspopup="true"` / `[attr.aria-expanded]="isUserMenuOpen()"`. Al
    pulsarlo alterna `isUserMenuOpen`. El desplegable
    `.dropdown-menu.dropdown-menu-end` contiene el botón `Cerrar sesión` con
    clase `dropdown-item`; al pulsarlo llama a `AuthService.clearSession()`,
    cierra menús y navega a `/login`.
- **RF-7:** el texto del usuario se calcula en este orden: `username` no vacío
  tras `trim`; si falta, `email` no vacío tras `trim`; si tampoco existe, el
  literal `Usuario`. La preferencia se muestra aunque `user` sea `null` pero
  `isLoggedIn()` sea verdadero.
- **RF-8:** `AuthService` expone `readonly currentUser: Signal<AuthUser | null>`
  y `readonly isLoggedIn: Signal<boolean>` (computed a partir del token
  reactivo), inicializados desde el storage al construirse y actualizados en
  `saveSession()` y `clearSession()`. Los métodos existentes `getToken()`,
  `getUser()`, `isAuthenticated()`, `login()`, `register()` y `clearSession()`
  conservan su contrato.
- **RF-9:** tras un login o registro exitosos, la navbar sustituye
  `Iniciar sesión` por el nombre de usuario sin recargar la página. Tras
  `Cerrar sesión`, sustituye el usuario por `Iniciar sesión`.
- **RF-10:** `HomeComponent` deja de mostrar usuario, email, JWT, botón de
  logout y enlace a MQTT, y deja de inyectar `AuthService`/`Router`. Renderiza
  un `<main>` con un `<h1 class="visually-hidden">Panel principal</h1>` y una
  única imagen:
  `<img src="/images/iot-lab.svg" alt="Laboratorio IoT con dispositivos y sensores conectados" class="img-fluid rounded shadow-sm home-image" />`.
- **RF-11:** se crea el asset local `public/images/iot-lab.svg`, SVG 16:9
  ilustrativo de un laboratorio IoT (mesa/dispositivos/sensores y conectividad)
  sin recursos externos (fuentes, scripts, imágenes o URLs remotas). Angular lo
  sirve como `/images/iot-lab.svg` y lo copia al build.
- **RF-12:** la barra y sus controles son accesibles: `<nav>` con
  `aria-label`, toggler con `aria-label`/`aria-controls`/`aria-expanded`,
  desplegable con `aria-expanded`, y controles nativos `<a>`/`<button>`
  operables por teclado.

## 3. Contratos de datos e interfaces

### Modelos / DTOs

No se crean DTOs nuevos. Se reutiliza `AuthUser` de
`src/app/features/auth/models/auth.models.ts`:

```ts
export interface AuthUser {
  id?: number | string;
  username?: string;
  email?: string;
  [key: string]: unknown;
}
```

### Servicios y tokens

- Servicio existente: `src/app/features/auth/services/auth.service.ts`
  - Ampliación del contrato público:
    ```ts
    readonly currentUser: Signal<AuthUser | null>;
    readonly isLoggedIn: Signal<boolean>;
    ```
  - Inicialización: `tokenSignal = signal(this.getToken())` y
    `userSignal = signal(this.getUser())`; `isLoggedIn = computed(() => !!tokenSignal())`;
    `currentUser = userSignal.asReadonly()`.
  - `saveSession(response: AuthResponse): string`: guarda token/usuario en
    storage como hasta ahora y actualiza `tokenSignal` con el token resuelto
    (`''` si no hay) y `userSignal` con `response.user ?? null`.
  - `clearSession(): void`: elimina `jwt` y `user` del storage y establece
    `tokenSignal('')` y `userSignal(null)`.
  - `getToken()`, `getUser()` e `isAuthenticated()` mantienen su
    implementación actual basada en storage.
- Componente de layout: `src/app/core/layouts/navbar/navbar.component.ts`
  - `NavbarComponent` standalone, `selector: 'app-navbar'`, `imports: [RouterLink, RouterLinkActive]`.
  - Inyección con `inject()`: `AuthService`, `Router`.
  - Estado y API pública:
    ```ts
    readonly currentUser = this.authService.currentUser;
    readonly isLoggedIn = this.authService.isLoggedIn;
    readonly isMenuOpen = signal(false);
    readonly isUserMenuOpen = signal(false);
    readonly displayName = computed(() => { /* username || email || 'Usuario' */ });

    toggleMenu(): void;
    toggleUserMenu(): void;
    closeMenus(): void;
    logout(): void;
    ```
  - `logout()`: `authService.clearSession()`, `closeMenus()`,
    `void router.navigate(['/login'])`.
- Tokens usados: los mismos existentes (`API_BASE_URL`, `BROWSER_STORAGE`) de
  forma indirecta a través de `AuthService`. No se añaden tokens nuevos.

### Contratos HTTP

No se añaden ni modifican endpoints. Se mantienen los existentes:

| Método | Endpoint (relativo a `API_BASE_URL`) | Request                  | Response OK          | Errores esperados        |
| ------ | ------------------------------------ | ------------------------ | -------------------- | ------------------------ |
| POST   | `/auth/login`                        | `{ username, password }` | `200` `AuthResponse` | `400`, `500`, `0`        |
| POST   | `/auth/register`                     | `RegisterRequest`        | `201` `AuthResponse` | `400`, `500`, `0`        |
| POST   | `/mqtt/publish`                      | query `topic`, `message` | `200` texto plano    | `400`, `401`, `500`, `0` |

### Rutas

| URL         | Componente / feature                     | Guard       | Título                  | Lazy           |
| ----------- | ---------------------------------------- | ----------- | ----------------------- | -------------- |
| `/login`    | `features/auth/components/login/`        | —           | `Iniciar sesión`        | `loadChildren` |
| `/register` | `features/auth/components/register/`     | —           | `Crear cuenta`          | `loadChildren` |
| `/home`     | `features/home/components/home/`         | `authGuard` | `Panel principal`       | `loadChildren` |
| `/mqtt`     | `features/mqtt/components/mqtt-publish/` | `authGuard` | `Publicar mensaje MQTT` | `loadChildren` |
| `**`        | redirección a `/login`                   | —           | —                       | —              |

`NavbarComponent` no define ruta: se renderiza en `AppComponent` junto a
`<router-outlet>`.

### Assets

| Ruta pública          | Archivo fuente              | Uso                       |
| --------------------- | --------------------------- | ------------------------- |
| `/images/iot-lab.svg` | `public/images/iot-lab.svg` | Imagen de portada `/home` |

`angular.json` ya sirve `public/**/*` como assets; no requiere cambios.

## 4. Casos borde y UX

- **Validaciones:** no hay formularios nuevos. Las validaciones de login,
  registro y MQTT no cambian.
- **Estados de sesión:**
  - Sin token: lado derecho con `Iniciar sesión`; sin botón de usuario ni
    desplegable.
  - Con token y `user` con `username`: se muestra `username` recortado.
  - Con token y `username` ausente o vacío: se muestra `email` recortado.
  - Con token y sin `username`/`email` (o `user` nulo): se muestra `Usuario`,
    pero el desplegable con `Cerrar sesión` sigue disponible.
  - Token almacenado pero usuario malformado en storage: `AuthService.getUser()`
    devuelve `null`; la navbar sigue considerando la sesión iniciada por token y
    usa el fallback `Usuario`.
- **Estados de menús:**
  - `isMenuOpen` empieza en `false`; cada click en el toggler lo invierte y
    actualiza `aria-expanded` y la clase `show` de `#main-navbar`.
  - `isUserMenuOpen` empieza en `false`; cada click en el botón de usuario lo
    invierte y actualiza `aria-expanded`; el menú solo se renderiza cuando está
    abierto.
  - Al pulsar `Home`, `MQTT`, la marca o `Cerrar sesión` se cierran ambos
    menús.
- **Responsive / “minimizar la pestaña”:**
  - Con `.navbar-expand-lg`, el menú se colapsa en el botón hamburguesa cuando
    el viewport es inferior a `lg` (992 px) y se muestra en fila a partir de
    `lg`; el toggler queda oculto por Bootstrap en `lg` o superior. No se añade
    listener de `resize` ni de visibilidad de pestaña.
  - El comportamiento se implementa con CSS de Bootstrap ya importado y Signals
    de Angular; no se carga `bootstrap.bundle.min.js`.
- **Accesibilidad:**
  - `<nav aria-label="Navegación principal">`.
  - Toggler: `aria-label="Abrir menú de navegación"`, `aria-controls="main-navbar"`,
    `aria-expanded` sincronizado.
  - Enlaces con `ariaCurrentWhenActive="page"` y clase `active` cuando
    corresponden.
  - Botón de usuario con `aria-haspopup="true"` y `aria-expanded` sincronizado;
    `Cerrar sesión` es un `<button type="button">` con clase `dropdown-item`.
  - Imagen con `alt` descriptivo y `h1` visualmente oculto para lectores de
    pantalla.
- **Bootstrap 5 (clases previstas):**
  - Navbar: `navbar`, `navbar-expand-lg`, `navbar-dark`, `bg-dark`,
    `container-fluid`, `navbar-brand`, `navbar-toggler`, `navbar-toggler-icon`,
    `collapse`, `navbar-collapse`, `show`, `navbar-nav`, `nav-item`, `nav-link`,
    `active`, `me-auto`, `ms-auto`, `dropdown`, `dropdown-toggle`,
    `dropdown-menu`, `dropdown-menu-end`, `dropdown-item`.
  - Home: `container`, `py-4`, `text-center`, `visually-hidden`, `img-fluid`,
    `rounded`, `shadow-sm` + SCSS propio mínimo `.home-hero` / `.home-image`
    (estilos por debajo del presupuesto de `anyComponentStyle` de 4 kB).
- **Imagen:** si el SVG no carga, el navegador muestra el texto alternativo; no
  se añade lógica JS de fallback.
- **Errores HTTP:** sin cambios respecto a `auth-error.ts` y `mqtt-error.ts`;
  cerrar sesión es local (no llama a red).

## 5. Plan de archivos

| Acción    | Ruta                                                                       | Propósito                                                            |
| --------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Crear     | `public/images/iot-lab.svg`                                                | Ilustración SVG local del laboratorio IoT (16:9, sin URLs externas)  |
| Crear     | `src/app/core/layouts/navbar/navbar.component.ts`                          | Componente standalone con Signals e `inject()`                       |
| Crear     | `src/app/core/layouts/navbar/navbar.component.html`                        | Plantilla Bootstrap `.navbar.navbar-expand-lg`                       |
| Crear     | `src/app/core/layouts/navbar/navbar.component.scss`                        | Ajustes visuales mínimos                                             |
| Crear     | `src/app/core/layouts/navbar/navbar.component.spec.ts`                     | Unitarios puros de la navbar con spies                               |
| Crear     | `src/app/core/layouts/navbar/navbar.component.integration.spec.ts`         | Integración con `AppComponent` + router + HTTP testing               |
| Modificar | `src/app/app.component.ts`                                                 | Renderizar `<app-navbar>` junto a `<router-outlet>`                  |
| Modificar | `src/app/features/auth/services/auth.service.ts`                           | Añadir `currentUser`/`isLoggedIn` reactivos y actualizarlos          |
| Modificar | `src/app/features/auth/services/auth.service.spec.ts`                      | Tests de señales tras `saveSession`, `clearSession` e init           |
| Modificar | `src/app/features/auth/testing/auth-test-doubles.ts`                       | Exponer spies `currentUser`/`isLoggedIn` en `createAuthServiceSpy()` |
| Modificar | `src/app/features/home/components/home/home.component.ts`                  | Eliminar lógica de sesión/logout; componente presentacional          |
| Modificar | `src/app/features/home/components/home/home.component.html`                | `h1` oculto + imagen `/images/iot-lab.svg`                           |
| Modificar | `src/app/features/home/components/home/home.component.scss`                | Estilos centrados y límite de altura de la imagen                    |
| Modificar | `src/app/features/home/components/home/home.component.spec.ts`             | Actualizar unitarios a imagen y ausencia de contenido previo         |
| Modificar | `src/app/features/home/components/home/home.component.integration.spec.ts` | Actualizar integración: imagen y guard; sin logout/enlace MQTT       |
| Modificar | `src/app/app.integration.spec.ts`                                          | Verificar que la shell sigue pasando (navbar + rutas)                |
| Modificar | `README.md`                                                                | Documentar navbar, estado reactivo y portada IoT                     |
| Modificar | `AGENTS.md`                                                                | `core/layouts/` deja de estar reservado; describir shell             |

> No se crea `features/**/testing/**` nuevo (los dobles de navbar viven en
> `features/auth/testing/`), por lo que no se tocan `tsconfig.app.json` ni
> `angular.json`.

## 6. Criterios de aceptación

Cada criterio debe ser verificable por tests y trazable a al menos un spec.

- **AC-1 (unitario – estructura):** Given `NavbarComponent` renderizado sin
  sesión, When se consulta el DOM, Then existe `nav.navbar.navbar-expand-lg` con
  `aria-label="Navegación principal"`, marca `Status Viewer` hacia `/home`,
  toggler `.navbar-toggler` con `aria-controls="main-navbar"` y
  `aria-expanded="false"`, enlaces `Home` (`/home`) y `MQTT` (`/mqtt`) siempre
  visibles, y a la derecha `Iniciar sesión` (`/login`) sin nombre de usuario ni
  desplegable.
  - Cubierto por: `navbar.component.spec.ts` -
    `should render a Bootstrap navbar with brand, toggler and navigation links` y
    `should show the login link when there is no session`
- **AC-2 (unitario – hamburguesa):** Given el menú colapsado, When se pulsa el
  toggler dos veces, Then `isMenuOpen()` pasa a `true`/`false`, la clase `show`
  y `aria-expanded` reflejan el estado, y al pulsar un enlace de navegación se
  cierra el menú.
  - Cubierto por: `navbar.component.spec.ts` -
    `should toggle the hamburger menu and update aria-expanded` y
    `should close the menus when a navigation link is clicked`
- **AC-3 (unitario – sesión y logout):** Given una sesión con usuario `laura`,
  When se renderiza la navbar, Then muestra `laura` y no `Iniciar sesión`; al
  pulsar el usuario se abre/cierra el desplegable con `Cerrar sesión`; al pulsar
  `Cerrar sesión` se llama a `AuthService.clearSession()` y a
  `Router.navigate(['/login'])` y se cierran los menús.
  - Cubierto por: `navbar.component.spec.ts` -
    `should show the username and logout action when there is a session` y
    `should toggle the user dropdown open and closed`
- **AC-4 (unitario – fallback de nombre):** Given una sesión sin `username` con
  `email`, Then se muestra el email; Given una sesión sin `username` ni `email`
  (o `user` nulo), Then se muestra `Usuario`.
  - Cubierto por: `navbar.component.spec.ts` -
    `should fall back to email and then Usuario when username is missing`
- **AC-5 (unitario – AuthService reactivo):** Given un `AuthService` con storage
  inicial, When se llama a `saveSession()` y luego a `clearSession()`, Then
  `isLoggedIn()` e `currentUser()` reflejan respectivamente `true`/usuario y
  `false`/`null`; la inicialización lee el estado existente del storage.
  - Cubierto por: `auth.service.spec.ts` -
    `should expose reactive login state and user after saving a session`,
    `should reset reactive login state and user after clearing the session` y
    `should initialize reactive login state from existing storage`
- **AC-6 (unitario – Home):** Given `HomeComponent`, When se renderiza, Then
  muestra un `h1.visually-hidden` con `Panel principal` y una única `img` con
  `src="/images/iot-lab.svg"`, `alt="Laboratorio IoT con dispositivos y sensores conectados"`
  y clase `img-fluid`; no muestra JWT, email ni botón de logout/enlace MQTT.
  - Cubierto por: `home.component.spec.ts` -
    `should render the IoT lab image and hidden heading` y
    `should not render session data or navigation actions`
- **AC-7 (integración – shell global):** Given `AppComponent` con `routes`,
  When se navega a `/login`, `/register`, `/home` (autenticado) y `/mqtt`
  (autenticado), Then `app-navbar` está presente en todas con los enlaces
  `Home`/`MQTT` y la marca; en `/home` y `/mqtt` el enlace activo recibe
  `active`/`aria-current="page"`.
  - Cubierto por: `navbar.component.integration.spec.ts` -
    `should render the navbar on every route and mark the active link`
- **AC-8 (integración – guard desde navbar):** Given un usuario sin sesión,
  When pulsa `Home` o `MQTT` en la navbar, Then la URL final es `/login` y se
  renderiza `LoginComponent`.
  - Cubierto por: `navbar.component.integration.spec.ts` -
    `should redirect to login when navigating to protected links without a session`
- **AC-9 (integración – login actualiza navbar):** Given un usuario en `/login`,
  When completa el login y el backend responde `200` con `token-123` y
  `laura`, Then tras navegar a `/home` la navbar muestra `laura` y ya no muestra
  `Iniciar sesión`.
  - Cubierto por: `navbar.component.integration.spec.ts` -
    `should show the username in the navbar after logging in`
- **AC-10 (integración – registro actualiza navbar):** Given un usuario en
  `/register`, When completa el registro y el backend responde `201` con
  `token-123` y `laura`, Then tras navegar a `/home` la navbar muestra `laura`.
  - Cubierto por: `navbar.component.integration.spec.ts` -
    `should show the username in the navbar after registering`
- **AC-11 (integración – logout desde navbar):** Given una sesión activa en
  `/home`, When pulsa el usuario y luego `Cerrar sesión`, Then storage queda sin
  `jwt` ni `user`, la URL es `/login` y la navbar muestra `Iniciar sesión`.
  - Cubierto por: `navbar.component.integration.spec.ts` -
    `should clear the session and return to login from the user dropdown`
- **AC-12 (integración – navegación Home/MQTT):** Given una sesión activa en
  `/home`, When pulsa `MQTT` en la navbar, Then se renderiza el formulario MQTT
  en `/mqtt`; al pulsar `Home`, Then vuelve a `/home` y se muestra la imagen.
  - Cubierto por: `navbar.component.integration.spec.ts` -
    `should navigate between home and mqtt from the navbar`
- **AC-13 (integración – Home con imagen):** Given un usuario autenticado en
  `/home`, Then se renderiza la imagen `/images/iot-lab.svg` con su `alt` y
  `Panel principal`; Given un usuario sin sesión, Then `/home` redirige a
  `/login` y no renderiza `app-home-page`.
  - Cubierto por: `home.component.integration.spec.ts` -
    `should render the IoT lab image for authenticated users` y
    `should redirect unauthenticated access to home to login`
- **AC-14 (calidad y build):** When se ejecuta
  `lint → test:unit → test:integration → test:coverage → build`, Then no hay
  errores de lint, todas las suites pasan, la cobertura unitaria y total es
  100 % en statements/branches/functions/lines, el build genera los chunks lazy
  existentes y copia `images/iot-lab.svg` en
  `dist/status-viewer-app/browser/images/iot-lab.svg`.
  - Cubierto por: verificación `/verify-spec` y comprobación del contenido de
    `dist/`.

## 7. Plan de pruebas

- **Unitarios (`*.spec.ts`):**
  - `navbar.component.spec.ts`: `TestBed` con `NavbarComponent`, override de
    imports a `[CommonModule]` (mismo patrón que `HomeComponent` para no cargar
    router real) y spies `createAuthServiceSpy()` + `createRouterSpy()`.
    Casos: estructura y enlaces; estado sin sesión; estado con sesión y logout;
    fallback de nombre; toggle de hamburguesa y cierre al pulsar enlace; toggle
    del desplegable de usuario. Sin `HttpTestingController` ni
    `RouterTestingHarness`.
  - `auth.service.spec.ts`: añadir casos de `isLoggedIn()`/`currentUser()` tras
    `saveSession()`, `clearSession()` e inicialización con storage precargado.
  - `home.component.spec.ts`: reescribir para imagen, `alt`, `h1` oculto y
    ausencia de datos de sesión/logout; sin providers de `AuthService`/`Router`.
  - `auth-test-doubles.ts`: `createAuthServiceSpy()` incluye spies de función
    `currentUser` (por defecto `null`) e `isLoggedIn` (por defecto `false`).
- **Integración (`*.integration.spec.ts`):**
  - `navbar.component.integration.spec.ts`: `TestBed` con `AppComponent` +
    `provideRouter(routes)`, `provideLocationMocks()`,
    `provideHttpClient(withInterceptors([authInterceptor]))`,
    `provideHttpClientTesting()`, `BROWSER_STORAGE` con
    `InMemoryStorageAdapter` y `API_BASE_URL` con `TEST_API_BASE_URL`;
    `afterEach` con `httpTesting.verify()`. Navegación con
    `TestBed.createComponent(AppComponent)` + `Router.navigateByUrl` (la shell
    incluye la navbar; `RouterTestingHarness` no renderiza `AppComponent`).
    Flujos: navbar en todas las rutas y enlace activo; guard desde navbar sin
    sesión; login completo actualizando navbar; registro completo actualizando
    navbar; logout desde desplegable; navegación Home ↔ MQTT.
  - `home.component.integration.spec.ts`: conservar patrón
    `RouterTestingHarness`, sustituir los casos de logout/enlace MQTT (ahora en
    navbar) por render de imagen y redirección de guard.
  - `app.integration.spec.ts`: sin cambios funcionales obligatorios; verificar
    que las aserciones existentes (`Panel principal`, redirects) siguen pasando
    con la shell y la navbar.
  - Resto de integraciones (`login`, `register`, `mqtt`, `home`): siguen
    usando `RouterTestingHarness` y no deben verse afectadas.
- **Cobertura:** mantener 100 % en unitarios y total
  (`npm run test:coverage:unit` y `npm run test:coverage`) en statements,
  branches, functions y lines, cubriendo todas las ramas de `displayName`,
  toggles de menús y fallback de usuario; no se añaden exclusiones nuevas.

## 8. Decisiones y riesgos

- **Supuestos:**
  - “Al minimizar la pestaña del navegador” se interpreta como el
    comportamiento responsive de `.navbar-expand-lg`: el menú se colapsa cuando
    el viewport baja de `lg` (992 px) y se despliega con el botón hamburguesa.
    No se implementa detección del evento de minimización real del navegador.
  - Bootstrap JS no está cargado en `angular.json` (solo CSS); el colapso y el
    desplegable se gestionan con Signals y clases Bootstrap, sin añadir
    `bootstrap.bundle.min.js`.
  - `AuthService` sigue siendo la fuente de verdad de sesión; las escrituras
    externas directas al storage no emiten cambios en los signals, solo
    `saveSession()`/`clearSession()`.
  - El SVG del laboratorio IoT es de creación propia para el proyecto y se
    sirve localmente desde `public/images/`.
  - `HomeComponent` queda como componente presentacional y el logout vive en el
    menú de usuario de la navbar (confirmado por el usuario).
- **Alternativas descartadas:**
  - Incorporar `bootstrap.bundle.min.js` para collapse/dropdown: añade
    dependencia JS global y complica los tests; Signals + CSS Bootstrap es
    suficiente.
  - Navbar por feature (solo en `home`/`mqtt`): duplica plantillas y no cubre
    login/register; se eligió layout global en `AppComponent`.
  - Mantener el logout en Home: redundante y contradice la decisión de portada
    solo con imagen.
  - Imagen por URL externa: riesgo offline, de licencias y de tests; se crea SVG
    local.
  - Listener manual de `resize` en TS: innecesario con el breakpoint CSS de
    Bootstrap.
  - Ruta `/menu`: la barra es layout, no página.
- **Riesgos / dependencias externas:**
  - Cambiar `AuthService` puede impactar mocks existentes; se actualiza
    `auth-test-doubles.ts` y se conservan los métodos actuales.
  - Cambiar `HomeComponent` rompe tests existentes que esperan usuario/JWT,
    logout o enlace MQTT; se actualizan unitarios e integración en esta feature.
  - El desplegable de usuario no implementa cierre por click fuera ni por
    `Escape`; se documenta como limitación y mejora futura.
  - El comportamiento visual exacto del breakpoint depende de Bootstrap 5.2.3
    ya instalado; los tests verifican clases/atributos, no estilos calculados.
  - La imagen no se valida visualmente por test; se verifica `src`, `alt`,
    existencia del archivo en `public/` y copia al build.

## 9. Verificación

- **Fecha:** `2026-12-29`
- **Lint:** `npm run lint` → `All files pass linting` (0 errores).
- **Tests unitarios:** `npm run test:unit` → `TOTAL: 84 SUCCESS` (0 fallos).
- **Tests integración:** `npm run test:integration` → `TOTAL: 20 SUCCESS` (0 fallos).
- **Cobertura:** `npm run test:coverage` → `TOTAL: 104 SUCCESS`; total
  `Statements 100% (251/251)`, `Branches 100% (64/64)`, `Functions 100% (51/51)`,
  `Lines 100% (236/236)`; unitaria
  (`npm run test:coverage:unit`, 84 tests) 100% en las cuatro métricas
  (`241/241`, `64/64`, `45/45`, `229/229`); integración
  (`npm run test:coverage:integration`, 20 tests) `Statements 74.1% (186/251)`,
  `Branches 50% (32/64)`, `Functions 78.43% (40/51)`, `Lines 72.88% (172/236)`.
- **Build:** `npm run build` → correcto (initial total `437.00 kB`: `main` 242.87 kB
  y `styles` 194.14 kB); chunks lazy `auth-routes` (12.03 kB), `mqtt-routes`
  (3.92 kB) y `home-routes` (847 B); `dist/status-viewer-app/browser/images/iot-lab.svg`
  presente (7591 bytes, idéntico al fuente).

| AC    | Estado (Cumple / No cumple / Parcial) | Tests que lo cubren                                                                                                                                                                                                                                                                            | Evidencia                                                                                                                                                                                                                                                            |
| ----- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1  | Cumple                                | `navbar.component.spec.ts`: `should render a Bootstrap navbar with brand, toggler and navigation links`, `should show the login link when there is no session`                                                                                                                                 | Verifica `nav.navbar.navbar-expand-lg[aria-label="Navegación principal"]`, marca `/home`, toggler con `aria-controls="main-navbar"` y `aria-expanded="false"`, `#main-navbar.collapse`, enlaces Home/MQTT, enlace `Iniciar sesión` y ausencia de dropdown sin sesión |
| AC-2  | Cumple                                | `navbar.component.spec.ts`: `should toggle the hamburger menu and update aria-expanded`, `should close the menus when a navigation link is clicked`                                                                                                                                            | Dos clicks en toggler alternan `isMenuOpen()` true/false con clase `show` y `aria-expanded`; click en enlace cierra ambos menús                                                                                                                                      |
| AC-3  | Cumple                                | `navbar.component.spec.ts`: `should show the username and logout action when there is a session`, `should toggle the user dropdown open and closed`                                                                                                                                            | Muestra `laura` sin `Iniciar sesión`; dropdown abre/cierra con `aria-expanded`; `Cerrar sesión` llama `clearSession()`, `Router.navigate(['/login'])` y cierra menús                                                                                                 |
| AC-4  | Cumple                                | `navbar.component.spec.ts`: `should fall back to email and then Usuario when username is missing`                                                                                                                                                                                              | Verifica `email` con `trim`, `Usuario` con username/email en blanco y con `user` nulo                                                                                                                                                                                |
| AC-5  | Cumple                                | `auth.service.spec.ts`: `should expose reactive login state and user after saving a session`, `should reset reactive login state and user after clearing the session`, `should initialize reactive login state from existing storage` (y `should save...`/`should set currentUser to null...`) | `saveSession()` activa `isLoggedIn()` y asigna `currentUser()`; `clearSession()` los reinicia; la construcción lee el estado existente del storage                                                                                                                   |
| AC-6  | Cumple                                | `home.component.spec.ts`: `should render the IoT lab image and hidden heading`, `should not render session data or navigation actions`                                                                                                                                                         | `main`, `h1.visually-hidden` con `Panel principal`, única `img[src="/images/iot-lab.svg"]` con `alt` y clases `img-fluid rounded shadow-sm home-image`; sin botones, enlaces ni datos de sesión                                                                      |
| AC-7  | Cumple                                | `navbar.component.integration.spec.ts`: `should render the navbar on every route and mark the active link`; `app.integration.spec.ts`: `should redirect the root route to login and render the login page`                                                                                     | `AppComponent` + `routes`; `app-navbar` presente en `/login`, `/register`, `/home` y `/mqtt` con marca y enlaces; enlaces activos con `active` y `aria-current="page"`                                                                                               |
| AC-8  | Cumple                                | `navbar.component.integration.spec.ts`: `should redirect to login when navigating to protected links without a session`                                                                                                                                                                        | Click en Home y MQTT sin sesión termina en `/login` con `LoginComponent` y sin páginas protegidas                                                                                                                                                                    |
| AC-9  | Cumple                                | `navbar.component.integration.spec.ts`: `should show the username in the navbar after logging in`                                                                                                                                                                                              | Flujo real de login (`POST /auth/login` 200 con `token-123`/`laura`); tras redirigir a `/home` la navbar muestra `laura` y elimina `Iniciar sesión` sin recarga                                                                                                      |
| AC-10 | Cumple                                | `navbar.component.integration.spec.ts`: `should show the username in the navbar after registering`                                                                                                                                                                                             | Flujo real de registro (`POST /auth/register` 201); tras `/home` la navbar muestra `laura` y elimina `Iniciar sesión`                                                                                                                                                |
| AC-11 | Cumple                                | `navbar.component.integration.spec.ts`: `should clear the session and return to login from the user dropdown`                                                                                                                                                                                  | Abre dropdown, pulsa `Cerrar sesión`; `jwt` y `user` quedan vacíos en storage, URL `/login` y navbar muestra `Iniciar sesión`                                                                                                                                        |
| AC-12 | Cumple                                | `navbar.component.integration.spec.ts`: `should navigate between home and mqtt from the navbar`                                                                                                                                                                                                | Desde `/home`, click en MQTT renderiza formulario en `/mqtt`; click en Home vuelve a `/home` con la imagen `/images/iot-lab.svg`                                                                                                                                     |
| AC-13 | Cumple                                | `home.component.integration.spec.ts`: `should render the IoT lab image for authenticated users`, `should redirect unauthenticated access to home to login`                                                                                                                                     | Con sesión renderiza la imagen con `alt` y `Panel principal`; sin sesión redirige a `/login` sin `app-home-page`                                                                                                                                                     |
| AC-14 | Cumple                                | Verificación `/verify-spec` (comandos de la sección 9)                                                                                                                                                                                                                                         | `lint` sin errores; 84 unitarios, 20 integración y 104 totales en verde; cobertura unitaria y total 100% en statements/branches/functions/lines; build con chunks lazy `auth-routes`, `mqtt-routes` y `home-routes` y `images/iot-lab.svg` copiado a `dist/`         |
