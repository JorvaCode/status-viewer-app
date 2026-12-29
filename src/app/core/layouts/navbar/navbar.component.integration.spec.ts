import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { Router, provideRouter } from '@angular/router';
import { AppComponent } from '@app/app.component';
import { routes } from '@app/app.routes';
import { API_BASE_URL } from '@core/config/api-config';
import { authInterceptor } from '@core/interceptors/auth.interceptor';
import { BROWSER_STORAGE } from '@core/storage/storage-adapter';
import { InMemoryStorageAdapter } from '@core/storage/testing/in-memory-storage';
import {
  AUTH_USER_FIXTURE,
  REGISTER_REQUEST_FIXTURE,
  TEST_API_BASE_URL,
  createAuthResponse,
} from '@features/auth/testing/auth-test-doubles';

const LOGIN_URL = `${TEST_API_BASE_URL}/auth/login`;
const REGISTER_URL = `${TEST_API_BASE_URL}/auth/register`;

describe('NavbarComponent integration', () => {
  let router: Router;
  let httpTesting: HttpTestingController;
  let storage: InMemoryStorageAdapter;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter(routes),
        provideLocationMocks(),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: BROWSER_STORAGE, useValue: storage },
        { provide: API_BASE_URL, useValue: TEST_API_BASE_URL },
      ],
    });

    router = TestBed.inject(Router);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  function authenticate(): void {
    storage.setItem('jwt', 'token-123');
    storage.setItem('user', JSON.stringify(AUTH_USER_FIXTURE));
  }

  async function renderAt(
    url: string,
  ): Promise<{ fixture: ComponentFixture<AppComponent>; element: HTMLElement }> {
    const fixture = TestBed.createComponent(AppComponent);
    await router.navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  async function clickAndSettle(
    fixture: ComponentFixture<AppComponent>,
    link: HTMLElement,
  ): Promise<void> {
    link.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('should render the navbar on every route and mark the active link', async () => {
    authenticate();
    const fixture = TestBed.createComponent(AppComponent);

    for (const url of ['/login', '/register', '/home', '/mqtt']) {
      await router.navigateByUrl(url);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const element = fixture.nativeElement as HTMLElement;
      const navbar = element.querySelector('app-navbar') as HTMLElement;
      expect(router.url).toBe(url);
      expect(navbar).toBeTruthy();
      expect(navbar.textContent).toContain('Status Viewer');
      expect(navbar.querySelector('a[routerLink="/home"]')).toBeTruthy();
      expect(navbar.querySelector('a[routerLink="/mqtt"]')).toBeTruthy();

      if (url === '/home') {
        const homeLink = navbar.querySelector(
          'a.nav-link[routerLink="/home"]',
        ) as HTMLAnchorElement;
        expect(homeLink.classList).toContain('active');
        expect(homeLink.getAttribute('aria-current')).toBe('page');
      }

      if (url === '/mqtt') {
        const mqttLink = navbar.querySelector(
          'a.nav-link[routerLink="/mqtt"]',
        ) as HTMLAnchorElement;
        expect(mqttLink.classList).toContain('active');
        expect(mqttLink.getAttribute('aria-current')).toBe('page');
      }
    }
  });

  it('should redirect to login when navigating to protected links without a session', async () => {
    const { fixture, element } = await renderAt('/login');
    const navbar = element.querySelector('app-navbar') as HTMLElement;

    const homeLink = navbar.querySelector('a[routerLink="/home"]') as HTMLAnchorElement;
    await clickAndSettle(fixture, homeLink);

    expect(router.url).toBe('/login');
    expect(element.querySelector('app-login-page')).toBeTruthy();
    expect(element.querySelector('app-home-page')).toBeNull();

    const mqttLink = navbar.querySelector('a[routerLink="/mqtt"]') as HTMLAnchorElement;
    await clickAndSettle(fixture, mqttLink);

    expect(router.url).toBe('/login');
    expect(element.querySelector('app-login-page')).toBeTruthy();
    expect(element.querySelector('app-mqtt-publish-page')).toBeNull();
  });

  it('should show the username in the navbar after logging in', async () => {
    const { fixture, element } = await renderAt('/login');
    const navbarBefore = element.querySelector('app-navbar') as HTMLElement;
    expect(navbarBefore.textContent).toContain('Iniciar sesión');

    const usernameInput = element.querySelector('#username') as HTMLInputElement;
    const passwordInput = element.querySelector('#password') as HTMLInputElement;
    const form = element.querySelector('form') as HTMLFormElement;

    usernameInput.value = 'laura';
    usernameInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'secreta';
    passwordInput.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    const request = httpTesting.expectOne(LOGIN_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'laura', password: 'secreta' });
    request.flush(createAuthResponse());
    await fixture.whenStable();
    fixture.detectChanges();

    const navbar = element.querySelector('app-navbar') as HTMLElement;
    expect(router.url).toBe('/home');
    expect(navbar.textContent).toContain('laura');
    expect(navbar.querySelector('a[routerLink="/login"]')).toBeNull();
    expect(navbar.textContent).not.toContain('Iniciar sesión');
  });

  it('should show the username in the navbar after registering', async () => {
    const { fixture, element } = await renderAt('/register');

    const usernameInput = element.querySelector('#register-username') as HTMLInputElement;
    const emailInput = element.querySelector('#register-email') as HTMLInputElement;
    const passwordInput = element.querySelector('#register-password') as HTMLInputElement;
    const form = element.querySelector('form') as HTMLFormElement;

    usernameInput.value = REGISTER_REQUEST_FIXTURE.username;
    usernameInput.dispatchEvent(new Event('input'));
    emailInput.value = REGISTER_REQUEST_FIXTURE.email;
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = REGISTER_REQUEST_FIXTURE.password;
    passwordInput.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    const request = httpTesting.expectOne(REGISTER_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(REGISTER_REQUEST_FIXTURE);
    request.flush(createAuthResponse(), { status: 201, statusText: 'Created' });
    await fixture.whenStable();
    fixture.detectChanges();

    const navbar = element.querySelector('app-navbar') as HTMLElement;
    expect(router.url).toBe('/home');
    expect(navbar.textContent).toContain('laura');
    expect(navbar.querySelector('a[routerLink="/login"]')).toBeNull();
  });

  it('should clear the session and return to login from the user dropdown', async () => {
    authenticate();
    const { fixture, element } = await renderAt('/home');
    const navbar = element.querySelector('app-navbar') as HTMLElement;

    expect(navbar.textContent).toContain('laura');
    const userButton = navbar.querySelector('button.dropdown-toggle') as HTMLButtonElement;
    userButton.click();
    fixture.detectChanges();

    const logoutButton = navbar.querySelector('button.dropdown-item') as HTMLButtonElement;
    expect(logoutButton).toBeTruthy();
    logoutButton.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const navbarAfter = element.querySelector('app-navbar') as HTMLElement;
    expect(router.url).toBe('/login');
    expect(storage.getItem('jwt')).toBeNull();
    expect(storage.getItem('user')).toBeNull();
    expect(navbarAfter.textContent).toContain('Iniciar sesión');
    expect(navbarAfter.textContent).not.toContain('Cerrar sesión');
    expect(navbarAfter.querySelector('a[routerLink="/login"]')).toBeTruthy();
  });

  it('should navigate between home and mqtt from the navbar', async () => {
    authenticate();
    const { fixture, element } = await renderAt('/home');
    const navbar = element.querySelector('app-navbar') as HTMLElement;

    expect(element.querySelector('app-home-page')).toBeTruthy();

    const mqttLink = navbar.querySelector('a[routerLink="/mqtt"]') as HTMLAnchorElement;
    await clickAndSettle(fixture, mqttLink);

    expect(router.url).toBe('/mqtt');
    expect(element.querySelector('app-mqtt-publish-page')).toBeTruthy();
    expect(element.querySelector('#mqtt-topic')).toBeTruthy();
    expect(element.querySelector('#mqtt-message')).toBeTruthy();

    const homeLink = navbar.querySelector('a[routerLink="/home"]') as HTMLAnchorElement;
    await clickAndSettle(fixture, homeLink);

    expect(router.url).toBe('/home');
    const image = element.querySelector('app-home-page img') as HTMLImageElement;
    expect(image).toBeTruthy();
    expect(image.getAttribute('src')).toBe('/images/iot-lab.svg');
  });
});
