import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideLocationMocks } from '@angular/common/testing';
import { Router, provideRouter } from '@angular/router';
import { API_BASE_URL } from './api-config';
import { App } from './app';
import { routes } from './app.routes';
import { BROWSER_STORAGE } from './storage/storage-adapter';
import { AUTH_USER_FIXTURE, TEST_API_BASE_URL } from './testing/auth-test-doubles';
import { InMemoryStorageAdapter } from './testing/in-memory-storage';

describe('App integration', () => {
  let router: Router;
  let storage: InMemoryStorageAdapter;

  beforeEach(async () => {
    storage = new InMemoryStorageAdapter();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        provideLocationMocks(),
        provideHttpClient(),
        { provide: BROWSER_STORAGE, useValue: storage },
        { provide: API_BASE_URL, useValue: TEST_API_BASE_URL },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
  });

  async function renderAt(url: string): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(App);
    await router.navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('should redirect the root route to login and render the login page', async () => {
    const element = await renderAt('/');

    expect(router.url).toBe('/login');
    expect(element.querySelector('app-login-page')).toBeTruthy();
  });

  it('should redirect unauthenticated access to home to login', async () => {
    const element = await renderAt('/home');

    expect(router.url).toBe('/login');
    expect(element.querySelector('app-login-page')).toBeTruthy();
    expect(element.querySelector('app-home-page')).toBeNull();
  });

  it('should render the home page for authenticated users', async () => {
    storage.setItem('jwt', 'token-123');
    storage.setItem('user', JSON.stringify(AUTH_USER_FIXTURE));

    const element = await renderAt('/home');

    expect(router.url).toBe('/home');
    expect(element.querySelector('app-home-page')).toBeTruthy();
    expect(element.textContent).toContain('Panel principal');
  });
});
