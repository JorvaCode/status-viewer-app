import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface AuthResponse {
  token?: string;
  accessToken?: string;
  jwt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly authUrl = 'http://localhost:8080/api/auth/login';

  constructor(private http: HttpClient) {}

  login(username: string, password: string) {
    return firstValueFrom(
      this.http.post<AuthResponse>(this.authUrl, {
        username,
        password
      })
    );
  }
}
