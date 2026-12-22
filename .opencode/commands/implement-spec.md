---
description: Implementa una spec aprobada aplicando las skills Angular del proyecto
---

Implementa la especificación indicada aplicando la metodología SDD y las skills
del proyecto.

Spec: $ARGUMENTS

Pasos obligatorios:

1. Si no se indica ninguna ruta, busca la spec adecuada en `docs/specs/` o pide
   al usuario que indique `docs/specs/<feature>.md`. Si la spec no existe o no
   está aprobada (`Status` distinto de `Approved` o `In Progress`), pídelo antes
   de escribir código.
2. Carga las skills `sdd-workflow`, `angular-service`, `angular-component`,
   `angular-routing-guards` y `angular-testing` (puedes leer los `SKILL.md` en
   `.opencode/skills/`).
3. Lee la spec completa, `AGENTS.md` y los archivos de las features cercanas
   para respetar la arquitectura feature-based, aliases, patrones de Signals,
   tokens de inyección, HTML accesible y Bootstrap 5.
4. Implementa únicamente lo que cubre la spec, en este orden:
   - Modelos/DTOs, interfaces y utilidades puras.
   - Servicios con `private readonly ... = inject(...)` y tokens existentes.
   - Componentes standalone con Signals, estados de carga/error y accesibilidad.
   - Rutas lazy (`<feature>.routes.ts` + `loadChildren`/`loadComponent`), guards
     e interceptores funcionales si la spec lo requiere.
   - Tests unitarios (`*.spec.ts`) e integración (`*.integration.spec.ts`)
     co-ubicados, con dobles en `testing/` y exclusiones de build/coverage si
     creas nuevas carpetas `testing/`.
5. No cambies lógica ni archivos fuera del plan de la spec. Si encuentras una
   ambigüedad o un requisito no cubierto, actualiza la spec o pregunta antes de
   improvisar.
6. Ejecuta como mínimo `npm run lint` y `npm run build`; ejecuta los specs
   afectados durante el desarrollo. No ocultes errores.
7. Al terminar, resume: archivos creados/modificados, desviaciones respecto a la
   spec (idealmente ninguna), y recuerda ejecutar
   `/verify-spec docs/specs/<feature>.md` para la validación completa.
