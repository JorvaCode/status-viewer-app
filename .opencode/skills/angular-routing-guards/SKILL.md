---
name: angular-routing-guards
description: Organiza rutas lazy por feature, guards e interceptores funcionales con inject() en Angular 22. Actívala al añadir o modificar rutas, loadChildren/loadComponent, guards de acceso o interceptores HTTP.
---

# Angular Routing, Guards e Interceptores

## Cuándo usarla

- Añadir una página o dominio nuevo con rutas en `src/app/features/<dominio>/`.
- Registrar rutas lazy en `src/app/app.routes.ts`.
- Proteger rutas con guards funcionales o añadir interceptores HTTP en `core/interceptors/`.

## Rutas por feature con lazy loading

- Cada feature tiene su archivo `src/app/features/<dominio>/<dominio>.routes.ts`
  que exporta `<DOMINIO>_ROUTES: Routes` (patrón `AUTH_ROUTES`, `HOME_ROUTES`):
  ```ts
  import { Routes } from '@angular/router';
  import { LoginComponent } from './components/login/login.component';

  export const AUTH_ROUTES: Routes = [
    { path: 'login', component: LoginComponent, title: 'Iniciar sesión' },
  ];
  ```
- `src/app/app.routes.ts` solo compone el árbol raíz y carga cada feature de forma
  perezosa con `loadChildren`:
  ```ts
  {
    path: '',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  ```
- Para una única página lazy puedes usar `loadComponent` dentro de la feature o en
  la raíz; para un dominio con varias rutas, usa `<dominio>.routes.ts` + `loadChildren`.
- Mantén las rutas existentes (`''` -> `login`, `home`, `**` -> `login`) y el orden:
  rutas específicas antes del comodín.
- Cada ruta de página debe tener `title` descriptivo en español (ej. `'Iniciar sesión'`).
- Tras el build deben aparecer chunks lazy separados (hoy `auth-routes` y
  `home-routes`); verifica que la nueva feature genera su propio chunk.

## Guards funcionales

- Ubicación: `src/app/features/<dominio>/guards/<nombre>.guard.ts` (patrón
  `features/auth/guards/auth.guard.ts`).
- Usa `CanActivateFn` (o `CanMatchFn`/`CanDeactivateFn` según el caso) funcional,
  sin clases, con `inject()`:
  ```ts
  export const authGuard: CanActivateFn = () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    return authService.isAuthenticated() ? true : router.createUrlTree(['/login']);
  };
  ```
- Devuelve `true`, `false` o `UrlTree` de redirección; nunca navegues dentro del
  guard con efectos laterales (`router.navigate`).
- Registra el guard en `canActivate` (o `canMatch`) de la ruta correspondiente
  (`home.routes.ts` importa `@features/auth/guards/auth.guard`).
- Evita bucles de redirección y estados de sesión duplicados: consulta `AuthService`
  (que delega en el storage inyectado), no `localStorage` directamente.

## Interceptores funcionales

- Ubicación: `src/app/core/interceptors/<nombre>.interceptor.ts`.
- Implementa `HttpInterceptorFn` e inyecta dependencias con `inject()`:
  ```ts
  export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const auth = inject(AuthService);
    const token = auth.getToken();
    return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req);
  };
  ```
- Registro en `src/app/app.config.ts` con
  `provideHttpClient(withInterceptors([authInterceptor]))`. Si conviven
  interceptores funcionales y de DI, combina `withInterceptors([...])` con
  `withInterceptorsFromDi()`.
- No interceptes URLs externas no deseadas, no añadas cabeceras a peticiones sin
  token y gestiona errores de forma centralizada solo si aporta valor; no silencies
  errores que la UI necesita mostrar.

## Tests

- Guard unitario (`<nombre>.guard.spec.ts`): providers con spies y
  `TestBed.runInInjectionContext(() => guard(route, state))`, comprobando `true`
  y `UrlTree`.
- Integración: `RouterTestingHarness` con `provideRouter(routes)`,
  `provideLocationMocks()` y navegación a la ruta protegida (ver
  `home.component.integration.spec.ts` y
  `mqtt-publish.component.integration.spec.ts`). Para probar la shell
  `AppComponent` (navbar + `<router-outlet>`) usa
  `TestBed.createComponent(AppComponent)` + `Router.navigateByUrl` (ver
  `navbar.component.integration.spec.ts`).
- Interceptor unitario: `provideHttpClient(withInterceptors([interceptor]))` +
  `provideHttpClientTesting()` y `HttpTestingController` para inspeccionar la
  cabecera clonada.
- Co-ubica los specs junto al guard/interceptor.

## Checklist antes de terminar

1. Feature con `<dominio>.routes.ts` y `loadChildren` en raíz (o `loadComponent`).
2. `title` en cada ruta y comodín raíz intacto.
3. Guard funcional con `inject()` y sin navegación imperativa.
4. Interceptor funcional registrado en `app.config.ts` si aplica.
5. Tests unitarios e integración; verifica chunks lazy en `npm run build`.
