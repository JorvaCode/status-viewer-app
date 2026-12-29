import { Injectable, inject, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-config';
import { BROWSER_STORAGE } from '@core/storage/storage-adapter';
import { AuthResponse, AuthUser, RegisterRequest } from '../models/auth.models';

const TOKEN_KEY = 'jwt';
const USER_KEY = 'user';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL).replace(/\/+$/, '');
  private readonly storage = inject(BROWSER_STORAGE);

  private readonly tokenSignal = signal(this.getToken());
  private readonly userSignal = signal<AuthUser | null>(this.getUser());

  readonly isLoggedIn = computed(() => !!this.tokenSignal());
  readonly currentUser = this.userSignal.asReadonly();

  login(username: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiBaseUrl}/auth/login`, { username, password });
  }

  register(payload: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiBaseUrl}/auth/register`, payload);
  }

  saveSession(response: AuthResponse): string {
    const token = response.accessToken ?? response.token ?? response.jwt ?? '';

    if (token) {
      this.storage.setItem(TOKEN_KEY, token);
    }
    if (response.user) {
      this.storage.setItem(USER_KEY, JSON.stringify(response.user));
    }

    this.tokenSignal.set(token);
    this.userSignal.set(response.user ?? null);

    return token;
  }

  getToken(): string {
    return this.storage.getItem(TOKEN_KEY) ?? '';
  }

  getUser(): AuthUser | null {
    const rawUser = this.storage.getItem(USER_KEY);
    if (!rawUser) {
      return null;
    }

    try {
      return JSON.parse(rawUser) as AuthUser;
    } catch {
      return null;
    }
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  clearSession(): void {
    this.storage.removeItem(TOKEN_KEY);
    this.storage.removeItem(USER_KEY);
    this.tokenSignal.set('');
    this.userSignal.set(null);
  }
}
