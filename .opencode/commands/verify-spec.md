---
description: Verifica una spec contra su implementación, tests, coverage y build
---

Verifica la implementación de la especificación indicada y entrega un informe de
cumplimiento verificable.

Spec: $ARGUMENTS

Pasos obligatorios:

1. Si no se indica ruta, localiza la spec en `docs/specs/` o pide
   `docs/specs/<feature>.md`. Si no existe, indícalo y detente.
2. Carga las skills `sdd-workflow` y `angular-testing` y lee la spec completa,
   especialmente los criterios de aceptación `AC-*` y el plan de pruebas.
3. Revisa cada `AC-*` contra la implementación real y sus tests:
   - Debe existir cobertura unitaria pura (spies/mocks, sin
     `HttpTestingController` en unitarios de componente) y de integración
     (flujo real con `RouterTestingHarness` o `TestBed` + `Router` para la shell
     `AppComponent`, y solo fronteras externas mockeadas) según corresponda.
   - Crea o actualiza los tests que falten sin romper la separación
     `*.spec.ts` vs `*.integration.spec.ts`.
   - Si detectas un fallo de implementación o un requisito incumplido, corrígelo
     de forma mínima y trazable a la spec; si el cambio altera el alcance,
     actualiza la spec y avísalo.
4. Ejecuta, en este orden, y captura el resultado real de cada comando:
   - `npm run lint`
   - `npm run test:unit`
   - `npm run test:integration`
   - `npm run test:coverage`
   - `npm run build`
5. Entrega un informe en Markdown con:
   - Tabla `AC | Estado (Cumple/No cumple/Parcial) | Tests que lo cubren | Evidencia`.
   - Resumen de resultados de lint, suites, cobertura (`text-summary` total,
     unitaria e integración) y build (incluidos chunks lazy esperados).
   - Lista de archivos creados/modificados.
   - Riesgos, deuda técnica o criterios no cubiertos.
6. Si y solo si todo está en verde y todos los AC se cumplen, actualiza el estado
   de la spec a `Implemented` y añade la fecha y el resumen de verificación en la
   sección de verificación de la spec. Si algo falla, mantenla en `In Progress`
   y explica exactamente qué falta.
