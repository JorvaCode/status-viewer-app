import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_BASE_URL } from '@core/config/api-config';
import { BROWSER_STORAGE } from '@core/storage/storage-adapter';
import { InMemoryStorageAdapter } from '@core/storage/testing/in-memory-storage';
import { AuthResponse } from '../models/auth.models';
import { AuthService } from './auth.service';
import {
  AUTH_USER_FIXTURE,
  REGISTER_REQUEST_FIXTURE,
  TEST_API_BASE_URL,
  createAuthResponse,
} from '../testing/auth-test-doubles';

const AUTH_URL = `${TEST_API_BASE_URL}/auth`;

describe('AuthService', () => {
  let service: AuthService;
  let httpTesting: HttpTestingController;
  let storage: InMemoryStorageAdapter;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: API_BASE_URL, useValue: TEST_API_BASE_URL },
        { provide: BROWSER_STORAGE, useValue: storage },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should POST credentials to the configured /auth/login endpoint', () => {
    let result: AuthResponse | undefined;

    service.login('laura', 'secreta').subscribe((response) => (result = response));

    const request = httpTesting.expectOne(`${AUTH_URL}/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'laura', password: 'secreta' });
    request.flush(createAuthResponse());

    expect(result).toEqual(createAuthResponse());
  });

  it('should POST the registration payload to the configured /auth/register endpoint', () => {
    let result: AuthResponse | undefined;

    service.register(REGISTER_REQUEST_FIXTURE).subscribe((response) => (result = response));

    const request = httpTesting.expectOne(`${AUTH_URL}/register`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(REGISTER_REQUEST_FIXTURE);
    request.flush(createAuthResponse(), { status: 201, statusText: 'Created' });

    expect(result).toEqual(createAuthResponse());
  });

  it('should save accessToken and user in the injected storage adapter', () => {
    const token = service.saveSession(createAuthResponse());

    expect(token).toBe('token-123');
    expect(storage.getItem('jwt')).toBe('token-123');
    expect(JSON.parse(storage.getItem('user') ?? '{}')).toEqual(AUTH_USER_FIXTURE);
  });

  it('should expose reactive login state and user after saving a session', () => {
    expect(service.isLoggedIn()).toBeFalse();
    expect(service.currentUser()).toBeNull();

    service.saveSession(createAuthResponse());

    expect(service.isLoggedIn()).toBeTrue();
    expect(service.currentUser()).toEqual(AUTH_USER_FIXTURE);
  });

  it('should set currentUser to null when saving a session without a user', () => {
    service.saveSession(createAuthResponse({ user: undefined }));

    expect(service.isLoggedIn()).toBeTrue();
    expect(service.currentUser()).toBeNull();
  });

  it('should reset reactive login state and user after clearing the session', () => {
    service.saveSession(createAuthResponse());

    service.clearSession();

    expect(service.isLoggedIn()).toBeFalse();
    expect(service.currentUser()).toBeNull();
  });

  it('should initialize reactive login state from existing storage', () => {
    storage.setItem('jwt', 'token-123');
    storage.setItem('user', JSON.stringify(AUTH_USER_FIXTURE));

    const freshService = TestBed.runInInjectionContext(() => new AuthService());

    expect(freshService.isLoggedIn()).toBeTrue();
    expect(freshService.currentUser()).toEqual(AUTH_USER_FIXTURE);
  });

  it('should fall back to token and then jwt when accessToken is absent', () => {
    expect(
      service.saveSession(createAuthResponse({ accessToken: undefined, token: 'token-2' })),
    ).toBe('token-2');
    expect(
      service.saveSession(
        createAuthResponse({ accessToken: undefined, token: undefined, jwt: 'token-3' }),
      ),
    ).toBe('token-3');
  });

  it('should return an empty token and not store it when the response has none', () => {
    const token = service.saveSession({
      accessToken: undefined,
      token: undefined,
      jwt: undefined,
      user: AUTH_USER_FIXTURE,
    });

    expect(token).toBe('');
    expect(storage.getItem('jwt')).toBeNull();
    expect(JSON.parse(storage.getItem('user') ?? '{}')).toEqual(AUTH_USER_FIXTURE);
  });

  it('should return the token and authentication status from the injected storage adapter', () => {
    expect(service.getToken()).toBe('');
    expect(service.isAuthenticated()).toBeFalse();

    storage.setItem('jwt', 'token-123');

    expect(service.getToken()).toBe('token-123');
    expect(service.isAuthenticated()).toBeTrue();
  });

  it('should return null when the stored user is missing or malformed', () => {
    expect(service.getUser()).toBeNull();

    storage.setItem('user', '{invalid-json');

    expect(service.getUser()).toBeNull();
  });

  it('should clear token and user from the injected storage adapter', () => {
    storage.setItem('jwt', 'token-123');
    storage.setItem('user', JSON.stringify(AUTH_USER_FIXTURE));

    service.clearSession();

    expect(storage.getItem('jwt')).toBeNull();
    expect(storage.getItem('user')).toBeNull();
  });
});
