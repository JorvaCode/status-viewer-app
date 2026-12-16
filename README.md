# status-viewer-app

Aplicación SPA en **Angular 22** con una pantalla de login y un visor de estado.
El login consume un backend en `http://localhost:8080`, guarda el JWT en
`localStorage` y muestra el estado de la sesión.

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
- [Scripts disponibles](#scripts-disponibles)
- [Flujo de autenticación](#flujo-de-autenticación)
- [Tests](#tests)
- [Build y Docker](#build-y-docker)
- [Integración continua](#integración-continua)
- [Kubernetes (`k8s/`)](#kubernetes-k8s)
- [OpenCode (`.opencode/`)](#opencode-opencode)
- [Convenciones](#convenciones)
- [Problemas conocidos](#problemas-conocidos)

---

## Stack

| Capa          | Tecnología                                      |
| ------------- | ----------------------------------------------- |
| Framework     | Angular 22 (standalone components, signals)     |
| Lenguaje      | TypeScript 6                                    |
| Estilos       | SCSS + Bootstrap 5                              |
| HTTP          | `@angular/common/http`                          |
| Tests         | Jasmine + Karma (ChromeHeadless)                |
| Lint/format   | ESLint (angular-eslint) + Prettier              |
| Servidor prod | nginx:alpine (imagen Docker)                    |
| Orquestación  | Kubernetes (Deployment, Service, Ingress...)    |
| Registro      | Quay.io (`quay.io/jorvacode/status-viewer-app`) |

## Estructura del proyecto

```text
.
├─ src/
│  ├─ app/
│  │  ├─ app.ts / app.html / app.scss      # Componente raíz
│  │  ├─ app.config.ts                     # Providers (HttpClient, Router)
│  │  ├─ app.routes.ts                     # Rutas (vacío por ahora)
│  │  ├─ auth.service.ts                   # POST al backend de login
│  │  └─ login.component.{ts,html,scss}    # Pantalla de login
│  ├─ main.ts                              # bootstrapApplication
│  ├─ index.html
│  └─ styles.scss
├─ k8s/                                    # Manifiestos de Kubernetes
├─ .opencode/                              # Configuración de OpenCode
├─ .github/workflows/                      # CI (Angular CI + CodeQL)
├─ dockerfile                              # nginx + dist compilado
├─ opencode.json                           # Config de OpenCode (raíz)
├─ AGENTS.md                               # Guía para agentes de código
└─ package.json
```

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

El backend de autenticación debe estar escuchando en
`http://localhost:8080/api/auth/login`. La URL está **hardcodeada** en
`src/app/auth.service.ts`; no existen ficheros de entorno de Angular.

## Scripts disponibles

| Comando                  | Descripción                                            |
| ------------------------ | ------------------------------------------------------ |
| `npm start`              | Servidor de desarrollo en `http://localhost:4200/`     |
| `npm run build`          | Build de producción en `dist/status-viewer-app/`       |
| `npm run watch`          | Build en modo watch (configuración development)        |
| `npm test`               | Tests con Jasmine/Karma en ChromeHeadless (una pasada) |
| `npm run lint`           | ESLint sobre `src/**/*.ts` y `src/**/*.html`           |
| `npx prettier --check .` | Comprueba el formato                                   |
| `npx prettier --write .` | Aplica el formato                                      |

Orden de verificación recomendado antes de abrir un PR:

```bash
npm run lint && npm test && npm run build
```

> No hay script de typecheck: TypeScript se valida implícitamente en
> `ng build` y `ng test`.

## Flujo de autenticación

1. `LoginComponent` mantiene `username`, `password`, `isLoading`, `error` y
   `token` como **signals**.
2. Al enviar el formulario, `AuthService.login()` hace
   `POST http://localhost:8080/api/auth/login` con `{ username, password }`.
3. La respuesta puede traer el token en `token`, `accessToken` o `jwt`.
4. El token se guarda en `localStorage` bajo la clave `jwt` y se muestra en
   pantalla.
5. `logout()` elimina la clave y limpia el estado.

La UI usa los bloques de control de Angular (`@if`) y muestra el formulario o
el estado de sesión según `isLoggedIn()`.

## Tests

```bash
npm test
```

Para ejecutar un único spec:

```bash
npx ng test --include='src/app/login.component.spec.ts'
```

En CI se ejecuta con flags específicos para el contenedor:

```bash
npm test -- --no-watch --browsers=Chrome_Headless_NoSandbox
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

4. **Skill de commits**: pide algo como “prepara un commit”. La skill
   `git-conventional-commit` clasifica el cambio y propone un mensaje con el
   formato `tipo(scope): descripción` (máx. 72 caracteres, presente, sin punto
   final).

5. **Servidores MCP** definidos en `.opencode/opencode.jsonc`:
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

6. Los ficheros de `.opencode/` que no quieras versionar están cubiertos por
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

- `src/app/app.html` incluye un documento HTML completo (`<!doctype html>`,
  `<html>`, `<body>`), lo que produce etiquetas anidadas dentro del
  `index.html`. Es probable que sea un bug pendiente de limpiar.
- La URL del backend está hardcodeada y no hay `environment.ts`.
- `vitest` aparece en `devDependencies` pero no está configurado: los tests usan
  Jasmine + Karma.
- El `Deployment` usa un digest fijo de la imagen; hay que actualizarlo a mano
  tras cada publicación en Quay.
- El `Secret` y el `PVC` son ejemplos: el secreto tiene credenciales de demo y
  el PVC no está montado en el contenedor.
