# Flujo Spec-Driven Development (SDD)

Manual rápido para desarrollar funcionalidades en `status-viewer-app` con
OpenCode usando especificaciones, skills y comandos reutilizables.

## Fases

```text
Idea / requisito
      │
      ▼
/spec-feature <requisito> ──► docs/specs/<feature>.md (Draft)
      │                         │
      │  preguntas aclaratorias │  revisión y aprobación
      ▼                         ▼
   (si falta contexto)     Spec Approved
                                │
                                ▼
/implement-spec docs/specs/<feature>.md
      │
      ▼
Implementación + tests co-ubicados (skills Angular)
      │
      ▼
/verify-spec docs/specs/<feature>.md
      │
      ├─ lint → test:unit → test:integration → test:coverage → build
      │
      ▼
Informe de cumplimiento AC + spec en Implemented
```

## Qué usar en cada fase

| Fase              | Acción del desarrollador                  | Comando / plantilla                       | Resultado                                                                                                |
| ----------------- | ----------------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1. Idea           | Describe el requisito en lenguaje natural | `/spec-feature <requisito>`               | Preguntas aclaratorias si falta contexto y spec en `docs/specs/<feature>.md`                             |
| 2. Spec           | Revisa y corrige la spec; apruébala       | `docs/sdd/SPEC_TEMPLATE.md` (plantilla)   | Spec con estado `Approved`                                                                               |
| 3. Implementación | Pide implementar la spec aprobada         | `/implement-spec docs/specs/<feature>.md` | Código + tests según `angular-component`, `angular-service`, `angular-routing-guards`, `angular-testing` |
| 4. Verificación   | Pide la validación completa               | `/verify-spec docs/specs/<feature>.md`    | Informe AC, resultados de lint/tests/coverage/build y spec en `Implemented`                              |
| 5. Cierre         | Prepara el commit                         | Skill `git-conventional-commit`           | Mensaje Conventional Commits                                                                             |

## Ejemplo práctico: "Recuperar contraseña"

1. Lanza:

   ```text
   /spec-feature Recuperar contraseña: formulario para solicitar un enlace de
   restablecimiento por email, mensaje de confirmación y manejo de errores HTTP
   ```

2. OpenCode leerá `AGENTS.md`, las skills y la feature `auth`, y creará
   `docs/specs/password-recovery.md` (o el nombre kebab que acordéis). Si faltan
   datos (endpoint real, payload, códigos de error, si habrá página de nueva
   contraseña), te hará preguntas antes de escribir código.
3. Revisa la spec: requisitos `RF-*`, contratos HTTP/DTOs, casos borde, plan de
   archivos, criterios `AC-*` y plan de pruebas. Cuando esté correcta, cambia el
   estado a `Approved`.
4. Implementa:

   ```text
   /implement-spec docs/specs/password-recovery.md
   ```

   Esperado: `ForgotPasswordRequest`/respuesta en `features/auth/models/`,
   método en `AuthService` usando `API_BASE_URL`, componente standalone con
   Signals y Bootstrap 5 en `features/auth/components/forgot-password/`, ruta en
   `features/auth/auth.routes.ts`, constante en `utils/auth-error.ts` si aplica,
   y tests unitarios + integración co-ubicados.

5. Verifica:

   ```text
   /verify-spec docs/specs/password-recovery.md
   ```

   Debes obtener el informe AC, suites en verde, cobertura y build con chunks
   lazy. Solo entonces la spec pasa a `Implemented`.

## Ejemplo práctico: "Perfil de usuario"

1. Especificación:

   ```text
   /spec-feature Perfil de usuario: ver y editar username/email del usuario
   autenticado, con validación, estado de carga y errores; persistir cambios
   mediante API y actualizar la sesión local
   ```

2. Aprobar `docs/specs/user-profile.md`.
3. Implementar con `/implement-spec docs/specs/user-profile.md`: previsiblemente
   crear feature `features/profile/` (o reutilizar `home` si la spec lo decide),
   servicio con `inject()`, modelos, componente standalone accesible, ruta lazy
   protegida con `authGuard`, y tests unitarios e integración.
4. Verificar con `/verify-spec docs/specs/user-profile.md`.

## Reglas que OpenCode aplicará automáticamente

- **Componentes:** standalone, Signals (`signal`, `computed`, `input`, `output`),
  `inject()`, HTML semántico accesible, Bootstrap 5, sin lógica de negocio pesada.
- **Servicios:** `private readonly ... = inject(...)`, SOLID, tokens
  `API_BASE_URL` y `BROWSER_STORAGE`, modelos tipados, errores HTTP mapeados.
- **Rutas:** `features/<dominio>/<dominio>.routes.ts`, lazy loading con
  `loadChildren`/`loadComponent`, guards e interceptores funcionales.
- **Tests:** unitarios puros (`*.spec.ts`, con spies; sin `HttpTestingController`
  en unitarios de componente) e integración (`*.integration.spec.ts`, con
  `RouterTestingHarness` o `TestBed` + `Router` para la shell `AppComponent`, y
  solo fronteras externas mockeadas), co-ubicados.
- **Verificación:** `lint → test:unit → test:integration → test:coverage → build`.

## Skills y comandos disponibles

- Skills (`.opencode/skills/<id>/SKILL.md`):
  - `angular-component`
  - `angular-service`
  - `angular-routing-guards`
  - `angular-testing`
  - `sdd-workflow`
  - `git-conventional-commit`
- Comandos (`.opencode/commands/<nombre>.md`):
  - `/spec-feature <requisito>`
  - `/implement-spec docs/specs/<feature>.md`
  - `/verify-spec docs/specs/<feature>.md`

## Checklist de revisión de una spec

- [ ] Contexto, objetivo y "fuera de alcance" claros.
- [ ] `RF-*` numerados y sin ambigüedad.
- [ ] Contratos de datos/HTTP/interfaces concretos.
- [ ] Casos borde y UX (validación, loading, errores, accesibilidad) definidos.
- [ ] Plan de archivos con rutas reales y tests co-ubicados.
- [ ] Cada `AC-*` es verificable y tiene tests asociados.
- [ ] Estado actualizado (`Draft` -> `Approved` -> `In Progress` -> `Implemented`).
