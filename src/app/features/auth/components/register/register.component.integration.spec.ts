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
  REGISTER_REQUEST_FIXTURE,
  TEST_API_BASE_URL,
  createAuthResponse,
} from '../../testing/auth-test-doubles';
import { RegisterComponent } from './register.component';

const REGISTER_URL = `${TEST_API_BASE_URL}/auth/register`;

describe('RegisterComponent integration', () => {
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

  function fillAndSubmitRegisterForm(): void {
    const root = harness.routeNativeElement as HTMLElement;
    const usernameInput = root.querySelector('#register-username') as HTMLInputElement;
    const emailInput = root.querySelector('#register-email') as HTMLInputElement;
    const passwordInput = root.querySelector('#register-password') as HTMLInputElement;
    const form = root.querySelector('form') as HTMLFormElement;

    usernameInput.value = REGISTER_REQUEST_FIXTURE.username;
    usernameInput.dispatchEvent(new Event('input'));
    emailInput.value = REGISTER_REQUEST_FIXTURE.email;
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = REGISTER_REQUEST_FIXTURE.password;
    passwordInput.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    harness.detectChanges();
  }

  it('should register through AuthService, persist the session and navigate to home', async () => {
    await harness.navigateByUrl('/register', RegisterComponent);

    fillAndSubmitRegisterForm();

    const request = httpTesting.expectOne(REGISTER_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(REGISTER_REQUEST_FIXTURE);
    request.flush(createAuthResponse(), { status: 201, statusText: 'Created' });
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/home');
    expect(authService.getToken()).toBe('token-123');
    expect(authService.getUser()).toEqual(AUTH_USER_FIXTURE);
    expect(storage.getItem('jwt')).toBe('token-123');
    expect(JSON.parse(storage.getItem('user') ?? '{}')).toEqual(AUTH_USER_FIXTURE);
    expect((harness.routeNativeElement as HTMLElement).textContent).toContain('Panel principal');
  });

  it('should keep the user on the register view and show the error on 400', async () => {
    await harness.navigateByUrl('/register', RegisterComponent);

    fillAndSubmitRegisterForm();

    const request = httpTesting.expectOne(REGISTER_URL);
    request.flush({ message: 'El usuario ya existe.' }, { status: 400, statusText: 'Bad Request' });
    await harness.fixture.whenStable();
    harness.detectChanges();

    const root = harness.routeNativeElement as HTMLElement;
    const submitButton = root.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(router.url).toBe('/register');
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('El usuario ya existe.');
    expect(submitButton.disabled).toBeFalse();
    expect(storage.getItem('jwt')).toBeNull();
    expect(storage.getItem('user')).toBeNull();
  });

  it('should navigate from register to login through the router link', async () => {
    await harness.navigateByUrl('/register', RegisterComponent);
    const root = harness.routeNativeElement as HTMLElement;
    const loginLink = root.querySelector('a[routerLink="/login"]') as HTMLAnchorElement;

    loginLink.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/login');
    expect((harness.routeNativeElement as HTMLElement).textContent).toContain('Iniciar sesión');
  });
});
