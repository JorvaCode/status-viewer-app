import { Router, UrlTree } from '@angular/router';
import { AuthResponse, AuthUser } from '../models/auth.models';
import { AuthService } from '../services/auth.service';

export function createAuthServiceSpy(): jasmine.SpyObj<AuthService> {
  const spy = jasmine.createSpyObj<AuthService>('AuthService', [
    'login',
    'register',
    'saveSession',
    'getToken',
    'getUser',
    'isAuthenticated',
    'clearSession',
  ]);

  spy.getToken.and.returnValue('');
  spy.getUser.and.returnValue(null);
  spy.isAuthenticated.and.returnValue(false);
  spy.saveSession.and.returnValue('');

  return spy;
}

export function createRouterSpy(): jasmine.SpyObj<Router> {
  const spy = jasmine.createSpyObj<Router>('Router', ['navigate', 'createUrlTree']);
  spy.navigate.and.resolveTo(true);
  spy.createUrlTree.and.returnValue({} as UrlTree);
  return spy;
}

export const TEST_API_BASE_URL = 'http://api.test/api';

export const REGISTER_REQUEST_FIXTURE = {
  username: 'laura',
  email: 'laura@example.com',
  password: 'secreta',
};

export const AUTH_USER_FIXTURE: AuthUser = {
  id: 1,
  username: 'laura',
  email: 'laura@example.com',
};

export function createAuthResponse(overrides: Partial<AuthResponse> = {}): AuthResponse {
  return {
    accessToken: 'token-123',
    tokenType: 'Bearer',
    user: { ...AUTH_USER_FIXTURE },
    ...overrides,
  };
}
