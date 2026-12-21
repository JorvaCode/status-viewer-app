export interface AuthUser {
  id?: number | string;
  username?: string;
  email?: string;
  [key: string]: unknown;
}

export interface AuthResponse {
  token?: string;
  accessToken?: string;
  jwt?: string;
  tokenType?: string;
  user?: AuthUser;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}
