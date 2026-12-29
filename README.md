# status-viewer-app

Aplicación SPA en **Angular 22** con barra de navegación global Bootstrap,
pantallas de **login**, **registro**, **panel principal** (portada con imagen de
un laboratorio IoT) y **publicación MQTT**. Consume un backend en
`http://localhost:8080/api` (configurable mediante ficheros de entorno) y gestiona la
sesión a través de un adaptador de almacenamiento inyectable con protección para
navegador/SSR.

El repositorio incluye, además del código de la aplicación:

- Manifiestos de **Kubernetes** en [`k8s/`](#kubernetes-k8s).
- Configuración de **OpenCode** (agentes, skill y servidores MCP) en
  [`.opencode/`](#opencode-opencode).
- Integración continua con **GitHub Actions** y publicación de la imagen en
  **Quay.io**.

---

## Tabla de contenidos

- [Stack](#stack)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Requisitos](#requisitos)
- [Puesta en marcha](#puesta-en-marcha)
- [Configuración de entornos](#configuración-de-entornos)
- [Scripts disponibles](#scripts-disponibles)
- [Flujo de autenticación](#flujo-de-autenticación)
- [Flujo MQTT](#flujo-mqtt)
- [Tests y cobertura](#tests-y-cobertura)
- [Build y Docker](#build-y-docker)
- [Integración continua](#integración-continua)
- [Kubernetes (`k8s/`)](#kubernetes-k8s)
- [OpenCode (`.opencode/`)](#opencode-opencode)
- [Convenciones](#convenciones)
- [Problemas conocidos](#problemas-conocidos)

---

## Stack

| Capa          | Tecnología                                          |
| ------------- | --------------------------------------------------- |
| Framework     | Angular 22 (standalone components, signals)         |
| Lenguaje      | TypeScript 6                                        |
| Estilos       | SCSS + Bootstrap 5                                  |
| HTTP          | `@angular/common/http`                              |
| Tests         | Jasmine + Karma (ChromeHeadless) + `karma-coverage` |
| Lint/format   | ESLint (angular-eslint) + Prettier                  |
| Servidor prod | nginx:alpine (imagen Docker)                        |
| Orquestación  | Kubernetes (Deployment, Service, Ingress...)        |
| Registro      | Quay.io (`quay.io/jorvacode/status-viewer-app`)     |

## Estructura del proyecto

```text
.
├─ src/
│  ├─ app/
│  │  ├─ app.component.ts                         # Componente raíz con navbar global y <router-outlet>
│  │  ├─ app.component.spec.ts                    # Test unitario del componente raíz
│  │  ├─ app.config.ts                            # Providers globales (HttpClient con authInterceptor, Router)
│  │  ├─ app.routes.ts                            # Rutas raíz con lazy loading por feature
│  │  ├─ app.integration.spec.ts                  # Test de integración de rutas raíz
│  │  ├─ core/
│  │  │  ├─ config/api-config.ts                  # InjectionToken API_BASE_URL
│  │  │  ├─ interceptors/auth.interceptor.ts      # Adjunta Authorization: Bearer a la API
│  │  │  ├─ layouts/navbar/                       # NavbarComponent global (Bootstrap, Signals y sesión)
│  │  │  └─ storage/
│  │  │     ├─ storage-adapter.ts                 # StorageAdapter, BrowserStorageAdapter y BROWSER_STORAGE
│  │  │     └─ testing/in-memory-storage.ts       # Stub de storage en memoria para tests
│  │  ├─ features/
│  │  │  ├─ auth/
│  │  │  │  ├─ auth.routes.ts                     # Rutas lazy de /login y /register
│  │  │  │  ├─ components/login/                  # LoginComponent, plantilla, estilos y tests
│  │  │  │  ├─ components/register/               # RegisterComponent, plantilla, estilos y tests
│  │  │  │  ├─ guards/auth.guard.ts               # Guard de las rutas privadas /home y /mqtt
│  │  │  │  ├─ models/auth.models.ts              # AuthUser, AuthResponse y RegisterRequest
│  │  │  │  ├─ services/auth.service.ts           # Login/registro HTTP y sesión
│  │  │  │  ├─ testing/auth-test-doubles.ts       # Spies y fixtures de auth
│  │  │  │  └─ utils/auth-error.ts                # Mapeo de errores HTTP de auth
│  │  │  ├─ home/
│  │  │  │  ├─ home.routes.ts                     # Ruta lazy y protegida /home
│  │  │  │  └─ components/home/                   # HomeComponent, plantilla, estilos y tests
│  │  │  └─ mqtt/
│  │  │     ├─ mqtt.routes.ts                     # Ruta lazy y protegida /mqtt
│  │  │     ├─ components/mqtt-publish/           # MqttPublishComponent, plantilla, estilos y tests
│  │  │     ├─ models/mqtt.models.ts              # PublishMqttRequest
│  │  │     ├─ services/mqtt.service.ts           # POST /mqtt/publish con respuesta texto
│  │  │     ├─ testing/mqtt-test-doubles.ts       # Spy y fixtures de MQTT
│  │  │     └─ utils/mqtt-error.ts                # Mapeo de errores HTTP de MQTT
│  │  └─ shared/
│  │     ├─ components/                           # Reservado para componentes reutilizables
│  │     ├─ directives/                           # Reservado para directivas
│  │     ├─ pipes/                                # Reservado para pipes
│  │     └─ utils/                                # Reservado para utilidades agnósticas
│  ├─ environments/
│  │  ├─ environment.ts                           # Configuración de producción
│  │  └─ environment.development.ts               # Configuración de desarrollo
│  ├─ main.ts                                     # bootstrapApplication
│  ├─ index.html
│  └─ styles.scss
├─ public/
│  └─ images/iot-lab.svg                          # Ilustración local de la portada
├─ scripts/
│  ├─ run-tests.mjs                               # Runner de tests y cobertura por modo
│  └─ open-coverage.mjs                           # Apertura del reporte HTML en el navegador
├─ k8s/                                           # Manifiestos de Kubernetes
├─ docs/
│  ├─ sdd/                                        # Guía y plantilla del flujo SDD
│  └─ specs/                                      # Especificaciones versionadas por feature
├─ .opencode/                              # Configuración de OpenCode
├─ .github/workflows/                      # CI (Angular CI + CodeQL)
├─ dockerfile                              # nginx + dist compilado
├─ opencode.json                           # Config de OpenCode (raíz)
├─ AGENTS.md                               # Guía para agentes de código
└─ package.json
```

Los tests (`*.spec.ts` y `*.integration.spec.ts`) están co-ubicados junto a
cada archivo fuente. `tsconfig.json` define los alias `@app/*`, `@core/*`,
`@features/*` y `@shared/*` para evitar imports relativos profundos. Los assets
estáticos se sirven desde `public/`; la portada usa `public/images/iot-lab.svg`.

## Requisitos

- **Node.js 24** y **npm 11** (el proyecto fija `npm@11.18.0` y usa
  `package-lock.json`).
- **Chrome/Chromium** para los tests (Karma usa el Chromium de Puppeteer).
- Opcional: **Docker** para construir la imagen y **kubectl** + un clúster para
  desplegar en Kubernetes.
- Opcional: **Java 17+** si quieres usar el servidor MCP `hello` de OpenCode.

## Puesta en marcha

```bash
npm install
npm start
```

La aplicación queda disponible en <http://localhost:4200/>.

El backend debe escuchar en `http://localhost:8080/api`. La URL base se
configura en los ficheros de entorno y se inyecta mediante el token
`API_BASE_URL` en `AuthService`, `MqttService` y `authInterceptor`.

## Configuración de entornos

- `src/environments/environment.ts`: configuración por defecto (producción).
- `src/environments/environment.development.ts`: configuración de desarrollo.
- `angular.json` aplica `fileReplacements` en la configuración `development`,
  de modo que `ng serve` y `ng build --configuration development` usan
  `environment.development.ts`.
- `API_BASE_URL` (`src/app/core/config/api-config.ts`) es un
  `InjectionToken<string>` cuya
  factoría por defecto devuelve `environment.apiBaseUrl`. `AuthService`,
  `MqttService` y `authInterceptor` lo inyectan con `inject()` y construyen las
  URLs (`/auth/login`, `/auth/register`, `/mqtt/publish`), por lo que los tests
  pueden sustituirlo fácilmente.

## Scripts disponibles

| Comando                             | Descripción                                                          |
| ----------------------------------- | -------------------------------------------------------------------- |
| `npm start`                         | Servidor de desarrollo en `http://localhost:4200/`                   |
| `npm run build`                     | Build de producción en `dist/status-viewer-app/`                     |
| `npm run watch`                     | Build en modo watch (configuración development)                      |
| `npm test`                          | Toda la suite (unitarios + integración) con Jasmine/Karma            |
| `npm run test:unit`                 | Solo tests unitarios (`*.spec.ts`, excluye `*.integration.spec.ts`)  |
| `npm run test:integration`          | Solo tests de integración (`*.integration.spec.ts`)                  |
| `npm run test:coverage`             | Toda la suite + reporte HTML en `coverage/total/index.html`          |
| `npm run test:coverage:unit`        | Solo unitarios + reporte HTML en `coverage/unit/index.html`          |
| `npm run test:coverage:integration` | Solo integración + reporte HTML en `coverage/integration/index.html` |
| `npm run coverage:open`             | Abre `coverage/total/index.html` en el navegador                     |
| `npm run coverage:open:unit`        | Abre `coverage/unit/index.html` en el navegador                      |
| `npm run coverage:open:integration` | Abre `coverage/integration/index.html` en el navegador               |
| `npm run lint`                      | ESLint sobre `src/**/*.ts` y `src/**/*.html`                         |
| `npx prettier --check .`            | Comprueba el formato                                                 |
| `npx prettier --write .`            | Aplica el formato                                                    |

Orden de verificación recomendado antes de abrir un PR:

```bash
npm run lint && npm test && npm run build
```

> No hay script de typecheck: TypeScript se valida implícitamente en
> `ng build` y `ng test`.

## Flujo de autenticación

### Rutas activas

Las features se cargan de forma perezosa: `app.routes.ts` usa `loadChildren`
para `AUTH_ROUTES` (`features/auth/auth.routes.ts`), `HOME_ROUTES`
(`features/home/home.routes.ts`) y `MQTT_ROUTES` (`features/mqtt/mqtt.routes.ts`).

- `/` → redirige a `/login`.
- `/login` → `LoginComponent`.
- `/register` → `RegisterComponent`.
- `/home` → `HomeComponent`, protegida por `authGuard`; sin token redirige a
  `/login`.
- `/mqtt` → `MqttPublishComponent`, protegida por `authGuard`; sin token
  redirige a `/login`.
- `**` → redirige a `/login`.

### Componentes, Signals y sesión

1. `LoginComponent` y `RegisterComponent` son standalone y gestionan el
   formulario con **signals** (`username`, `email`, `password`, `isLoading`,
   `error`, `success`) y validaciones manuales antes de enviar. `LoginComponent`
   mantiene además `token` e `isLoggedIn` como `computed`.
2. Al enviar el formulario, `AuthService.login()` hace
   `POST ${API_BASE_URL}/auth/login` con `{ username, password }` y
   `AuthService.register()` hace `POST ${API_BASE_URL}/auth/register` con
   `{ username, email, password }`.
3. La respuesta puede traer el token en `accessToken`, `token` o `jwt`. En caso
   de éxito (`200`/`201`), `AuthService.saveSession()` guarda el token bajo la
   clave `jwt` y el usuario bajo `user` en el `StorageAdapter` inyectado
   (`BROWSER_STORAGE`). `AuthService` expone además `isLoggedIn` (`computed`
   sobre el token) y `currentUser` (`Signal` del usuario), que se inicializan
   desde storage y se actualizan en `saveSession()`/`clearSession()`.
4. `BROWSER_STORAGE` usa `BrowserStorageAdapter`, que comprueba la existencia
   de `window.localStorage` y degrada de forma segura si no está disponible
   (SSR, navegación privada o cuota agotada). En tests se sustituye por
   `InMemoryStorageAdapter`.
5. Tras autenticarse, el componente navega a `/home`. `HomeComponent` es
   presentacional y muestra la imagen local `/images/iot-lab.svg` con un `h1`
   visualmente oculto (`Panel principal`); los datos de sesión y el logout viven
   en la navbar global.
6. Los errores HTTP (`400`, `500`, `0`, etc.) se traducen a mensajes claros con
   `getAuthErrorMessage()` y se muestran en las alertas de los formularios.
7. `NavbarComponent` (`src/app/core/layouts/navbar/`) se renderiza en
   `AppComponent` sobre `<router-outlet>` en todas las rutas. Incluye la marca
   `Status Viewer`, enlaces `Home` (`/home`) y `MQTT` (`/mqtt`) con
   `routerLinkActive`, y a la derecha `Iniciar sesión` sin sesión o el nombre de
   usuario (username → email → `Usuario`) con desplegable `Cerrar sesión`. El
   menú hamburguesa responsive y el desplegable se controlan con Signals y
   clases Bootstrap 5, sin cargar Bootstrap JS.

## Flujo MQTT

### Interceptor de autenticación

`src/app/core/interceptors/auth.interceptor.ts` define el interceptor funcional
`authInterceptor`, registrado en `app.config.ts` con
`provideHttpClient(withInterceptors([authInterceptor]))`.

- Obtiene el token con `AuthService.getToken()`.
- Si hay token y la URL empieza por `API_BASE_URL` (normalizada sin `/` final),
  clona la petición añadiendo la cabecera `Authorization: Bearer <token>`.
- Si no hay token o la petición va a una URL externa, delega sin cambios.

El backend protege `/api/mqtt/publish` con `JwtAuthenticationFilter`, por lo que
sin esta cabecera responde `401`.

### Publicación de mensajes

1. `MqttPublishComponent` (standalone, en `/mqtt`) gestiona con signals `topic`,
   `message`, `isLoading`, `error` y `success`.
2. Valida antes de enviar: `topic` y `message` requeridos, `topic` sin espacios
   y `message` de hasta 500 caracteres. Los valores se recortan (`trim`).
3. `MqttService.publish()` hace
   `POST ${API_BASE_URL}/mqtt/publish?topic=...&message=...` con
   `responseType: 'text'`; el `authInterceptor` añade el JWT.
4. En éxito muestra `Mensaje MQTT enviado correctamente.`, limpia el mensaje y
   conserva el topic. En error conserva ambos campos y muestra el mensaje
   traducido por `getMqttErrorMessage()` (`500` con texto del backend, `500`
   vacío, `0`, otros estados como `401`, `Error` y valores desconocidos).

## Tests y cobertura

El runner es **Jasmine + Karma** con Chromium de Puppeteer (`karma.conf.js`).
La cobertura usa `karma-coverage` con reportes HTML y `text-summary`, y la
carpeta `coverage/` está ignorada en `.gitignore`.

### Estrategia de testing

- **Tests unitarios (`*.spec.ts`, sin `.integration`):** aíslan cada pieza.
  Los componentes mockean sus servicios y `Router` con spies de Jasmine;
  `AuthService`, `MqttService` y `authInterceptor` usan `HttpTestingController`
  para el borde HTTP y un `InMemoryStorageAdapter` + `API_BASE_URL` de prueba
  para no depender del estado global del navegador. El guard y las utilidades
  `auth-error` y `mqtt-error` se prueban como funciones puras.
- **Tests de integración (`*.integration.spec.ts`):** usan piezas reales
  (componentes, rutas, `AuthService`, `authInterceptor`, `authGuard`) dejando
  los mocks únicamente en los bordes externos: red HTTP con
  `HttpTestingController`, storage en memoria y URL de API de test. La mayoría
  usa `RouterTestingHarness`; la integración de la navbar monta `AppComponent`
  con `TestBed` + `Router.navigateByUrl` porque el harness no renderiza la
  shell. Cubren login/registro, guard de `/home` y `/mqtt`, envío MQTT con
  `Authorization: Bearer`, error de backend, navegación Home ↔ MQTT y la navbar
  global renderizada por `AppComponent` (enlace activo, redirección del guard,
  actualización tras login/registro y logout desde el desplegable).
- **Cobertura actual:** la suite unitaria y la total están al 100% en
  statements, branches, functions y lines; la de integración se centra en los
  flujos críticos y no persigue el 100% de ramas.

### Comandos

```bash
npm test                        # Toda la suite (unitarios + integración)
npm run test:unit               # Solo unitarios
npm run test:integration        # Solo integración
npm run test:coverage           # Suite completa + coverage/total/index.html
npm run test:coverage:unit      # Unitarios + coverage/unit/index.html
npm run test:coverage:integration # Integración + coverage/integration/index.html
```

Para ejecutar un único spec:

```bash
npx ng test --include='src/app/features/auth/components/login/login.component.spec.ts'
```

En CI se ejecuta con flags específicos para el contenedor:

```bash
npm test -- --no-watch --browsers=Chrome_Headless_NoSandbox
```

### Visualizar reportes de cobertura

Los scripts `test:coverage*` generan un `index.html` navegable:

- `coverage/total/index.html`
- `coverage/unit/index.html`
- `coverage/integration/index.html`

Puedes abrirlos con los scripts incluidos:

```bash
npm run coverage:open
npm run coverage:open:unit
npm run coverage:open:integration
```

O abrir el archivo directamente:

```powershell
# Windows (PowerShell/cmd)
start coverage\total\index.html
start coverage\unit\index.html
start coverage\integration\index.html
```

```bash
# macOS / Linux
open coverage/total/index.html
xdg-open coverage/unit/index.html
```

## Build y Docker

```bash
npm run build
docker build -t quay.io/jorvacode/status-viewer-app:latest .
docker push quay.io/jorvacode/status-viewer-app:latest
```

El `dockerfile` es mínimo: parte de `nginx:alpine` y copia
`dist/status-viewer-app/browser` a `/usr/share/nginx/html`. Por eso **hay que
compilar antes** de construir la imagen.

## Integración continua

| Workflow                       | Qué hace                                                                                                                          |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `.github/workflows/ci.yml`     | En push/PR a `main`: `npm ci` → lint → test → build → login en Quay → build y push de la imagen (`latest` y `${{ github.sha }}`). |
| `.github/workflows/codeql.yml` | Análisis estático de JavaScript con CodeQL en push/PR a `main`.                                                                   |

Secretos necesarios en GitHub: `QUAY_USERNAME` y `QUAY_PASSWORD`.

---

## Kubernetes (`k8s/`)

Este directorio contiene los manifiestos para desplegar la aplicación en un
clúster de Kubernetes. **Usar Kubernetes no es obligatorio para desarrollar la
app**: es la infraestructura de ejemplo/despliegue del proyecto y sirve para
practicar y demostrar un despliegue completo (Namespace, configuración,
secretos, almacenamiento, Deployment, Service, Ingress y Jobs).

### Qué hay en cada archivo

| Archivo              | Recurso                 | Para qué sirve                                                                                    |
| -------------------- | ----------------------- | ------------------------------------------------------------------------------------------------- |
| `namespace.yml`      | `Namespace`             | Crea el namespace `status-viewer`, donde viven todos los recursos.                                |
| `configmap.yml`      | `ConfigMap`             | Variables no sensibles (`APP_NAME`, `APP_VERSION`, `ENVIRONMENT`, `LOG_LEVEL`).                   |
| `secret.yml`         | `Secret` (Opaque)       | Credenciales de ejemplo (`API_TOKEN`, `ADMIN_PASSWORD`). **No usar en producción tal cual.**      |
| `pvc.yml`            | `PersistentVolumeClaim` | Solicita 1Gi con `storageClassName: standard`. El montaje está comentado en el Deployment.        |
| `deployment.yml`     | `Deployment`            | 3 réplicas de `status-viewer`, imagen fijada por digest, probes y límites de CPU/memoria.         |
| `service.yml`        | `Service` (ClusterIP)   | Expone el Deployment en el puerto `8080` y lo redirige al `80` del contenedor.                    |
| `ingress.yml`        | `Ingress` (nginx)       | Publica `status-viewer.local` por HTTPS usando el secreto TLS `status-viewer-tls`.                |
| `job.yml`            | `Job`                   | Job de ejemplo con `busybox` que imprime un mensaje y termina.                                    |
| `cronjob.yml`        | `CronJob`               | CronJob de ejemplo que se ejecuta cada 2 minutos e imprime la fecha.                              |
| `ingress-nginx.conf` | Configuración de nginx  | Fichero auxiliar de nginx para pruebas locales (proxy a `frontend:80`); **no lo aplica kubectl**. |

### Cómo desplegarlo

Requisitos: un clúster accesible con `kubectl` y un **Ingress Controller**
(por ejemplo ingress-nginx). En minikube:

```bash
minikube addons enable ingress
```

Aplica los manifiestos en orden (el namespace primero):

```bash
kubectl apply -f k8s/namespace.yml
kubectl apply -f k8s/configmap.yml
kubectl apply -f k8s/secret.yml
kubectl apply -f k8s/pvc.yml
kubectl apply -f k8s/deployment.yml
kubectl apply -f k8s/service.yml
kubectl apply -f k8s/ingress.yml
# Opcionales (ejemplos de batch):
kubectl apply -f k8s/job.yml
kubectl apply -f k8s/cronjob.yml
```

O todo de una vez (el namespace debe existir antes; si no, aplica primero
`namespace.yml`):

```bash
kubectl apply -f k8s/
```

Verificación y acceso:

```bash
kubectl get all -n status-viewer
kubectl rollout status deployment/status-viewer -n status-viewer
kubectl logs -f deployment/status-viewer -n status-viewer
kubectl port-forward svc/status-viewer-service 8080:8080 -n status-viewer
```

Con el port-forward, abre <http://localhost:8080>. Para entrar por el Ingress,
añade a tu `hosts` (`C:\Windows\System32\drivers\etc\hosts` o `/etc/hosts`):

```text
127.0.0.1 status-viewer.local
```

### TLS

`ingress.yml` referencia el secreto `status-viewer-tls`, que **no se versiona**.
Créalo antes de aplicar el Ingress:

```bash
kubectl create secret tls status-viewer-tls \
  --cert=tls.crt \
  --key=tls.key \
  -n status-viewer
```

Para un entorno local puedes generar un certificado autofirmado con `openssl` o
`mkcert`.

### Imagen y actualizaciones

El Deployment fija la imagen por **digest**:

```text
quay.io/jorvacode/status-viewer-app@sha256:...
```

Cada vez que CI publica una imagen nueva, el digest cambia. Para actualizar el
despliegue puedes:

- Cambiar el digest en `deployment.yml` y aplicar el manifiesto, o
- Usar `kubectl set image` con un tag concreto:

```bash
kubectl set image deployment/status-viewer \
  status-viewer=quay.io/jorvacode/status-viewer-app:<sha> \
  -n status-viewer
```

### Notas sobre los manifiestos

- `configmap.yml` se inyecta completo con `envFrom`, así que todas sus claves
  llegan como variables de entorno al contenedor.
- `secret.yml` contiene valores de demo en texto plano. En un entorno real usa
  `stringData` solo como plantilla y gestiona los secretos con Sealed Secrets,
  External Secrets o similar.
- El `Deployment` define `livenessProbe` y `readinessProbe` HTTP contra `/` en
  el puerto 80.
- Hay bloques comentados (`nodeSelector`, `env`, volúmenes) que sirven de
  ejemplo para experimentar.
- `ingress-nginx.conf` es un nginx independiente que hace `proxy_pass` a
  `frontend:80`. Está pensado para pruebas locales (por ejemplo, con Docker
  Compose) y no forma parte del Ingress de Kubernetes.

---

## OpenCode (`.opencode/`)

[OpenCode](https://opencode.ai) es un agente de código para terminal. El
directorio `.opencode/` contiene la **personalización del proyecto**: agentes,
skills y servidores MCP que se cargan automáticamente al abrir OpenCode en este
repositorio. Si solo quieres ejecutar la app Angular, puedes ignorar este
directorio.

### Contenido

| Ruta                                        | Qué es                                                                                       |
| ------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `opencode.json` (raíz)                      | Configuración de proyecto: modelo por defecto y agente por defecto.                          |
| `.opencode/opencode.jsonc`                  | Configuración de proyecto (JSONC) con modelo, agente por defecto, agentes y servidores MCP.  |
| `.opencode/agents/depurador.md`             | Agente primario para depurar errores. Puede editar con confirmación y ejecutar bash.         |
| `.opencode/agents/revisor.md`               | Subagente de revisión de código: solo analiza, tiene `edit: deny` y `bash: deny`.            |
| `.opencode/skills/git-conventional-commit/` | Skill que genera mensajes de commit siguiendo Conventional Commits.                          |
| `.opencode/skills/angular-*/`               | Skills de componentes, servicios, rutas/guards, testing y flujo SDD (`sdd-workflow`).        |
| `.opencode/commands/`                       | Comandos `/spec-feature`, `/implement-spec` y `/verify-spec` para el ciclo SDD.              |
| `docs/sdd/` y `docs/specs/`                 | Guía SDD, plantilla de especificación y specs versionadas por feature.                       |
| `.opencode/mcps/mcp-hello/`                 | Servidor MCP de ejemplo empaquetado como JAR (`mcp-hello-1.0-SNAPSHOT-all.jar`).             |
| `.opencode/package.json`                    | Declara `@opencode-ai/plugin`; está ignorado por git (junto con `node_modules` y lockfiles). |

> OpenCode fusiona la configuración: los ficheros `.opencode/opencode.json(c)`
> tienen prioridad sobre los `opencode.json(c)` de la raíz. Mantén ambos
> coherentes si cambias modelo o agente por defecto.

### Cómo usarlo

1. Instala OpenCode (<https://opencode.ai/docs/>) y ejecútalo dentro del
   repositorio:

   ```bash
   opencode
   ```

2. La configuración se detecta automáticamente. No hace falta reiniciar tras
   editar los ficheros de `.opencode/`: OpenCode recarga agentes, skills y MCP.

3. **Agentes**:
   - `depurador` es un agente **primario**: cámbialo con `Tab` en la TUI.
   - `revisor` es un **subagente**: se invoca con `@revisor` o de forma
     automática cuando la tarea encaja con su descripción.
   - El agente por defecto es `build`.

4. **Skills de desarrollo Angular y SDD**: las skills `angular-component`,
   `angular-service`, `angular-routing-guards`, `angular-testing` y
   `sdd-workflow` se cargan bajo demanda. Para desarrollar una funcionalidad usa
   el ciclo SDD documentado en [`docs/sdd/WORKFLOW.md`](docs/sdd/WORKFLOW.md):
   `/spec-feature`, `/implement-spec` y `/verify-spec`.

5. **Skill de commits**: pide algo como “prepara un commit”. La skill
   `git-conventional-commit` clasifica el cambio y propone un mensaje con el
   formato `tipo(scope): descripción` (máx. 72 caracteres, presente, sin punto
   final).

6. **Servidores MCP** definidos en `.opencode/opencode.jsonc`:
   - `hello`: ejecuta el JAR con `java -jar`. Necesita **Java** instalado y
     expone la tool `hello` (saluda a una persona). Es un ejemplo mínimo de MCP
     local.
   - `filesystem`: lanza `@modelcontextprotocol/server-filesystem` vía `npx`
     sobre `C:/Users/Jorva/MCP`. Es una **ruta personal**: si no existe en tu
     máquina, cambia esa ruta o elimina el servidor del JSONC.

   Comprueba el estado con:

   ```bash
   opencode mcp list
   ```

7. Los ficheros de `.opencode/` que no quieras versionar están cubiertos por
   `.opencode/.gitignore` (`node_modules`, `package.json`, `package-lock.json`,
   `bun.lock`, `.gitignore`).

> `AGENTS.md` en la raíz complementa esta configuración con instrucciones
> permanentes para cualquier agente: comandos, orden de verificación,
> arquitectura y gotchas del proyecto.

---

## Convenciones

- **Commits**: [Conventional Commits](https://www.conventionalcommits.org/)
  (`feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `build`,
  `ci`). Formato `tipo(scope): descripción`.
- **Prettier**: ancho 100, comillas simples, parser de Angular para `.html`.
- **EditorConfig**: indentación de 2 espacios, UTF-8, newline final.
- **ESLint**: componentes con prefijo `app` en kebab-case; directivas con
  prefijo `app` en camelCase.
- Los componentes nuevos se generan por defecto con SCSS.

## Problemas conocidos

- `vitest` aparece en `devDependencies` pero no está configurado: los tests usan
  Jasmine + Karma.
- El `Deployment` usa un digest fijo de la imagen; hay que actualizarlo a mano
  tras cada publicación en Quay.
- El `Secret` y el `PVC` son ejemplos: el secreto tiene credenciales de demo y
  el PVC no está montado en el contenedor.
- El desplegable de usuario de la navbar no se cierra al hacer click fuera ni
  con `Escape`: Bootstrap JS no está cargado y los menús se controlan con
  Signals y clases CSS.
- Karma registra un `404 /images/iot-lab.svg` benigno durante los tests porque
  el servidor de tests no sirve `public/`; el asset sí se copia al build.
