---
name: sdd-workflow
description: Metodología Spec-Driven Development para redactar, aprobar e implementar especificaciones técnicas antes de escribir código. Actívala al crear specs en docs/specs, usar /spec-feature, /implement-spec o /verify-spec, o planificar una funcionalidad nueva.
---

# SDD Workflow (Spec-Driven Development)

## Principio

Ninguna funcionalidad se implementa sin una especificación aprobada en
`docs/specs/<nombre-feature>.md`. La spec es la fuente de verdad de alcance,
contratos y criterios de aceptación; el código y los tests deben poder trazarse
contra ella.

## Fases

1. **Idea -> Spec (`/spec-feature <requisito>`)**
   - Analiza el proyecto real (`AGENTS.md`, skills, feature existente más cercana).
   - Si falta contexto (endpoints, DTOs, validaciones, alcance, errores), pregunta
     antes de asumir nada. No escribas código en esta fase.
   - Crea `docs/specs/<kebab-case>.md` siguiendo `docs/sdd/SPEC_TEMPLATE.md` con
     estado `Draft`.
   - El desarrollador revisa y aprueba la spec (estado `Approved`).
2. **Implementación (`/implement-spec docs/specs/<feature>.md`)**
   - Solo sobre specs `Approved`.
   - Aplica las skills `angular-service`, `angular-component`,
     `angular-routing-guards` y, para tests, `angular-testing`.
   - Implementa en el orden: modelos/contratos -> utilidades/servicios -> componentes
     -> rutas/guards/interceptores -> tests.
   - No salgas del alcance de la spec; si detectas un hueco, actualiza la spec o
     pregunta antes de improvisar.
3. **Verificación (`/verify-spec docs/specs/<feature>.md`)**
   - Comprueba AC-1..AC-N contra tests unitarios e integración.
   - Ejecuta lint, tests, coverage y build.
   - Entrega informe de cumplimiento y actualiza el estado de la spec a
     `Implemented` solo si todo pasa.

## Estructura obligatoria de una spec

Toda spec debe contener estas secciones (plantilla en `docs/sdd/SPEC_TEMPLATE.md`):

1. **Contexto y objetivo** — problema, valor, en alcance y fuera de alcance.
2. **Requisitos funcionales** — lista numerada `RF-1`, `RF-2`, ...
3. **Contratos de datos e interfaces** — modelos/DTOs, tokens, métodos de servicio,
   contratos HTTP (método, ruta, request, response, errores) y rutas.
4. **Casos borde y UX** — validaciones, estados de carga/error/vacío, accesibilidad,
   comportamiento responsive y clases Bootstrap previstas.
5. **Plan de archivos** — tabla con acción (crear/modificar), ruta exacta según la
   arquitectura feature-based y propósito. Incluye archivos de test y, si se crea
   `testing/`, las exclusiones de build/coverage necesarias.
6. **Criterios de aceptación** — `AC-1`, `AC-2`, ... verificables mediante tests
   (formato Given/When/Then o expectativa explícita). Cada AC debe indicar al menos
   el test que lo cubre.
7. **Plan de pruebas** — specs unitarios y de integración a crear/actualizar y
   objetivo de cobertura.
8. **Decisiones y riesgos** — supuestos, alternativas descartadas, dependencias
   externas pendientes.

## Reglas de redacción

- Escribe criterios **observables y comprobables**; evita "funciona bien" o
  "es rápido".
- Prefiere datos concretos: nombres de endpoint, payload de ejemplo, códigos HTTP,
  mensajes de error esperados y rutas de navegación.
- Separa claramente **requisitos** de **decisiones de implementación**.
- Mantén el alcance explícito ("fuera de alcance") para evitar creep.
- Usa los contratos y patrones existentes (`API_BASE_URL`, `BROWSER_STORAGE`,
  `AuthService`, `getAuthErrorMessage`) como referencia.
- Las specs viven versionadas en el repo: `docs/specs/<feature>.md`.

## Skills relacionadas

- `angular-component` — UI, Signals, accesibilidad, Bootstrap.
- `angular-service` — servicios, SOLID, tokens, modelos, errores HTTP.
- `angular-routing-guards` — rutas lazy, guards e interceptores funcionales.
- `angular-testing` — unitarios puros, integración y coverage.
- `git-conventional-commit` — mensajes de commit al cerrar la tarea.

## Comandos

- `/spec-feature <requisito>` — crea la especificación.
- `/implement-spec docs/specs/<feature>.md` — implementa una spec aprobada.
- `/verify-spec docs/specs/<feature>.md` — valida AC, tests, coverage, lint y build.

## Checklist de calidad SDD

- [ ] La spec existe, está aprobada y no tiene ambigüedades bloqueantes.
- [ ] Cada `RF` y `AC` tiene trazabilidad con tests concretos.
- [ ] El plan de archivos respeta `core/features/shared` y co-ubicación de tests.
- [ ] El alcance no incluye cambios no pedidos.
