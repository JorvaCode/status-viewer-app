import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideLocationMocks } from '@angular/common/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '@app/app.routes';
import { API_BASE_URL } from '@core/config/api-config';
import { BROWSER_STORAGE } from '@core/storage/storage-adapter';
import { InMemoryStorageAdapter } from '@core/storage/testing/in-memory-storage';
import { AUTH_USER_FIXTURE, TEST_API_BASE_URL } from '@features/auth/testing/auth-test-doubles';
import { HomeComponent } from './home.component';

describe('HomeComponent integration', () => {
  let harness: RouterTestingHarness;
  let router: Router;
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
  });

  it('should render the IoT lab image for authenticated users', async () => {
    storage.setItem('jwt', 'token-123');
    storage.setItem('user', JSON.stringify(AUTH_USER_FIXTURE));

    await harness.navigateByUrl('/home', HomeComponent);
    const root = harness.routeNativeElement as HTMLElement;
    const images = root.querySelectorAll('img');
    const image = images[0] as HTMLImageElement;

    expect(router.url).toBe('/home');
    expect(images.length).toBe(1);
    expect(image.getAttribute('src')).toBe('/images/iot-lab.svg');
    expect(image.getAttribute('alt')).toBe(
      'Laboratorio IoT con dispositivos y sensores conectados',
    );
    expect(root.querySelector('h1.visually-hidden')?.textContent).toContain('Panel principal');
    expect(root.textContent).not.toContain('Cerrar sesión');
  });

  it('should redirect unauthenticated access to home to login', async () => {
    await harness.navigateByUrl('/home');
    harness.detectChanges();

    const root = harness.routeNativeElement as HTMLElement;
    expect(router.url).toBe('/login');
    expect(root.querySelector('app-home-page')).toBeNull();
    expect(root.textContent).toContain('Iniciar sesión');
    expect(root.querySelector('#username')).toBeTruthy();
  });
});
