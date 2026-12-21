import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '@app/app.routes';
import { API_BASE_URL } from '@core/config/api-config';
import { BROWSER_STORAGE } from '@core/storage/storage-adapter';
import { InMemoryStorageAdapter } from '@core/storage/testing/in-memory-storage';
import { AuthService } from '../../services/auth.service';
import {
  AUTH_USER_FIXTURE,
  TEST_API_BASE_URL,
  createAuthResponse,
} from '../../testing/auth-test-doubles';
import { LoginComponent } from './login.component';

const LOGIN_URL = `${TEST_API_BASE_URL}/auth/login`;

describe('LoginComponent integration', () => {
  let harness: RouterTestingHarness;
  let httpTesting: HttpTestingController;
  let router: Router;
  let authService: AuthService;
  let storage: InMemoryStorageAdapter;

  beforeEach(async () => {
    storage = new InMemoryStorageAdapter();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideLocationMocks(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: BROWSER_STORAGE, useValue: storage },
        { provide: API_BASE_URL, useValue: TEST_API_BASE_URL },
      ],
    });

    harness = await RouterTestingHarness.create();
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    authService = TestBed.inject(AuthService);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  function fillAndSubmitLoginForm(): void {
    const root = harness.routeNativeElement as HTMLElement;
    const usernameInput = root.querySelector('#username') as HTMLInputElement;
    const passwordInput = root.querySelector('#password') as HTMLInputElement;
    const form = root.querySelector('form') as HTMLFormElement;

    usernameInput.value = 'laura';
    usernameInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'secreta';
    passwordInput.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    harness.detectChanges();
  }

  it('should log in through AuthService, persist the session and navigate to home', async () => {
    await harness.navigateByUrl('/login', LoginComponent);

    fillAndSubmitLoginForm();

    const request = httpTesting.expectOne(LOGIN_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'laura', password: 'secreta' });
    request.flush(createAuthResponse());
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/home');
    expect(authService.getToken()).toBe('token-123');
    expect(authService.getUser()).toEqual(AUTH_USER_FIXTURE);
    expect(storage.getItem('jwt')).toBe('token-123');
    expect((harness.routeNativeElement as HTMLElement).textContent).toContain('Panel principal');
  });

  it('should stay on login and show the backend error on 400', async () => {
    await harness.navigateByUrl('/login', LoginComponent);

    fillAndSubmitLoginForm();

    const request = httpTesting.expectOne(LOGIN_URL);
    request.flush(
      { message: 'Credenciales incorrectas.' },
      { status: 400, statusText: 'Bad Request' },
    );
    await harness.fixture.whenStable();
    harness.detectChanges();

    const root = harness.routeNativeElement as HTMLElement;
    expect(router.url).toBe('/login');
    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      'Credenciales incorrectas.',
    );
    expect((root.querySelector('button[type="submit"]') as HTMLButtonElement).disabled).toBeFalse();
    expect(storage.getItem('jwt')).toBeNull();
  });

  it('should navigate from login to register through the router link', async () => {
    await harness.navigateByUrl('/login', LoginComponent);
    const root = harness.routeNativeElement as HTMLElement;
    const registerLink = root.querySelector('a[routerLink="/register"]') as HTMLAnchorElement;

    registerLink.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/register');
    expect((harness.routeNativeElement as HTMLElement).textContent).toContain('Crear cuenta');
  });
});
