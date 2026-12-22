import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideLocationMocks } from '@angular/common/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '@app/app.routes';
import { API_BASE_URL } from '@core/config/api-config';
import { BROWSER_STORAGE } from '@core/storage/storage-adapter';
import { InMemoryStorageAdapter } from '@core/storage/testing/in-memory-storage';
import { AuthService } from '@features/auth/services/auth.service';
import { AUTH_USER_FIXTURE, TEST_API_BASE_URL } from '@features/auth/testing/auth-test-doubles';
import { HomeComponent } from './home.component';

describe('HomeComponent integration', () => {
  let harness: RouterTestingHarness;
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
        { provide: BROWSER_STORAGE, useValue: storage },
        { provide: API_BASE_URL, useValue: TEST_API_BASE_URL },
      ],
    });

    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
    authService = TestBed.inject(AuthService);
  });

  it('should show the authenticated user, clear the session and navigate to login on logout', async () => {
    storage.setItem('jwt', 'token-123');
    storage.setItem('user', JSON.stringify(AUTH_USER_FIXTURE));

    await harness.navigateByUrl('/home', HomeComponent);
    const root = harness.routeNativeElement as HTMLElement;

    expect(root.textContent).toContain('laura');
    expect(root.textContent).toContain('laura@example.com');
    expect(root.textContent).toContain('token-123');

    const logoutButton = root.querySelector('button') as HTMLButtonElement;
    logoutButton.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/login');
    expect(authService.getToken()).toBe('');
    expect(authService.getUser()).toBeNull();
    expect(storage.getItem('jwt')).toBeNull();
    expect(storage.getItem('user')).toBeNull();
    expect((harness.routeNativeElement as HTMLElement).textContent).toContain('Iniciar sesión');
  });

  it('should navigate to the MQTT publish page from home', async () => {
    storage.setItem('jwt', 'token-123');
    storage.setItem('user', JSON.stringify(AUTH_USER_FIXTURE));

    await harness.navigateByUrl('/home', HomeComponent);
    const root = harness.routeNativeElement as HTMLElement;
    const mqttLink = root.querySelector('a[routerLink="/mqtt"]') as HTMLAnchorElement;

    expect(mqttLink).toBeTruthy();
    expect(mqttLink.textContent).toContain('Publicar mensaje MQTT');

    mqttLink.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(router.url).toBe('/mqtt');
    const mqttRoot = harness.routeNativeElement as HTMLElement;
    expect(mqttRoot.querySelector('#mqtt-topic')).toBeTruthy();
    expect(mqttRoot.querySelector('#mqtt-message')).toBeTruthy();
    expect(mqttRoot.textContent).toContain('Publicar mensaje MQTT');
  });
});
