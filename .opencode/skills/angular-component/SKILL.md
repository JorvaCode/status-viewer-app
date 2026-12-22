---
name: angular-component
description: Desarrolla y revisa componentes Angular 22 standalone con Signals, HTML semántico accesible y Bootstrap 5. Actívala al crear o modificar componentes, plantillas, estilos o formularios en src/app/features o src/app/shared.
---

# Angular Component (UI y UX)

## Cuándo usarla

- Crear o modificar componentes en `src/app/features/<dominio>/components/<nombre>/`.
- Crear piezas reutilizables en `src/app/shared/components/<nombre>/`.
- Cambiar plantillas HTML, validaciones de formulario o estados visuales.

## Convenciones reales del proyecto

- **Standalone:** `standalone: true`, `imports` explícitos (sin `NgModule`).
- **Nomenclatura:** `LoginComponent` en `login.component.ts`, selector `app-login-page`
  (prefijo `app` en kebab-case). Los estilos usan `styleUrls: ['./<nombre>.component.scss']`.
- **SCSS por componente** y SCSS global en `src/styles.scss`.
- **Aliases:** usa `@core/*`, `@features/*`, `@shared/*`; dentro de la misma feature
  se permiten imports relativos (`../../services/auth.service`).
- **Formato:** Prettier con 100 columnas, comillas simples, 2 espacios.
- **Tests co-ubicados:** `<nombre>.component.spec.ts` (unitario) y
  `<nombre>.component.integration.spec.ts` (integración).

## Estado reactivo con Signals

- Usa `signal()` para el estado local de UI (`username`, `email`, `password`,
  `isLoading`, `error`, `success`) y `computed()` para estado derivado
  (`isLoggedIn = computed(() => !!this.token())`).
- En componentes nuevos, expón entradas con `input()` / `input.required<T>()` y
  salidas con `output<T>()`; no añadas `@Input`/`@Output` decoradores nuevos.
- Inyecta dependencias solo con `private readonly dependencia = inject(...)`.
- Mantén el componente **delgado**: orquesta estado de UI y delega HTTP, sesión,
  persistencia y reglas de negocio en servicios y utilidades puras.
- No uses `HttpClient`, `localStorage` ni claves de sesión directamente en un componente.
- Suscripciones HTTP: maneja `next`/`error` con `error: (error: unknown)` y usa
  `finalize(() => this.isLoading.set(false))`. Para streams de larga duración usa
  `takeUntilDestroyed()`.
- Valida el formulario con lógica simple de UI; si la validación crece, extráela
  a una función pura en `utils/` o a un servicio.

## Plantillas, formularios y accesibilidad

- Usa HTML semántico (`<main>`, `<section>`, `<form>`, `<h1>`).
- Cada `<label for="id">` debe coincidir con el `id` del input; usa
  `autocomplete` correcto (`username`, `email`, `current-password`, `new-password`).
- Formularios con validación manual: `(submit)="onSubmit($event)"`, `novalidate`,
  `event.preventDefault()` en el handler y `required` en los campos.
- Vincula signals con `[value]="username()"` y
  `(input)="username.set($any($event.target).value)"`. Evita manipular el DOM
  (`document.querySelector`) y expresiones complejas en la plantilla.
- Botones: `type="submit"` en el envío y `type="button"` en acciones que no envían.
- Estados de carga: `[disabled]="isLoading()"`, texto alternativo ("Entrando...")
  y spinner con `aria-hidden="true"`.
- Errores y éxito: `role="alert"` para errores y `role="status"` para éxito.
- Usa control de flujo moderno `@if`, `@for (item of items(); track item.id)` y
  `@else`; no uses `*ngIf`/`*ngFor` en código nuevo.
- No añadas `CommonModule` si solo necesitas control de flujo nativo; impórtalo
  solo si usas pipes/directivas de Angular. `RouterLink` se importa explícitamente.

## Bootstrap 5

- Bootstrap 5 CSS está cargado globalmente desde `angular.json`. Prefiere sus
  clases nativas (`container`, `card`, `mb-3`, `form-label`, `form-control`,
  `form-text`, `invalid-feedback`, `btn`, `btn-primary`, `btn-outline-secondary`,
  `alert`, `alert-danger`, `alert-success`, `spinner-border`, `mt-3`, etc.).
- Usa SCSS propio solo para layout/branding específico de la feature; no reescribas
  componentes de Bootstrap ni importes Bootstrap JS salvo necesidad justificada.
- Los componentes actuales de auth usan clases propias (`login-shell`,
  `login-card`); no hace falta migrarlos si no se toca su diseño.

## Checklist antes de terminar

1. El componente cumple la spec/AC correspondiente (`docs/specs/`).
2. Sin lógica de negocio pesada ni acceso directo a red/storage.
3. HTML accesible (labels, ids, autocomplete, roles, estados de carga/error).
4. Tests unitarios e integración según la skill `angular-testing`.
5. `npx prettier --write <archivos>` y `npm run lint` sin errores.
