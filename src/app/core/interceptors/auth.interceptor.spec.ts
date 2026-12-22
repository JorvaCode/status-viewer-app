import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_BASE_URL } from '@core/config/api-config';
import { AuthService } from '@features/auth/services/auth.service';
import { TEST_API_BASE_URL, createAuthServiceSpy } from '@features/auth/testing/auth-test-doubles';
import { authInterceptor } from './auth.interceptor';

const PUBLISH_URL = `${TEST_API_BASE_URL}/mqtt/publish`;

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let authServiceSpy: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    authServiceSpy = createAuthServiceSpy();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: TEST_API_BASE_URL },
        { provide: AuthService, useValue: authServiceSpy },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should attach the Bearer token to API requests when a session exists', () => {
    authServiceSpy.getToken.and.returnValue('token-123');

    http.get(PUBLISH_URL, { responseType: 'text' }).subscribe();

    const request = httpTesting.expectOne(PUBLISH_URL);
    expect(request.request.headers.get('Authorization')).toBe('Bearer token-123');
    request.flush('ok');
  });

  it('should not add Authorization when there is no token', () => {
    authServiceSpy.getToken.and.returnValue('');

    http.get(PUBLISH_URL, { responseType: 'text' }).subscribe();

    const request = httpTesting.expectOne(PUBLISH_URL);
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush('ok');
  });

  it('should not add Authorization to requests outside the configured API base URL', () => {
    authServiceSpy.getToken.and.returnValue('token-123');

    http.get('https://external.example.com/data').subscribe();

    const request = httpTesting.expectOne('https://external.example.com/data');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush({});
  });
});
