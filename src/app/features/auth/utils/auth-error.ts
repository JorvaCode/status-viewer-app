import { HttpErrorResponse } from '@angular/common/http';

export interface AuthErrorMessages {
  badRequestFallback: string;
  defaultError: string;
}

export function getAuthErrorMessage(error: unknown, messages: AuthErrorMessages): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Inténtalo de nuevo.';
    }

    if (error.status === 400) {
      const body = error.error as { message?: string; error?: string } | string | null;
      if (typeof body === 'string' && body.trim()) {
        return body;
      }
      if (body && typeof body === 'object') {
        return body.message ?? body.error ?? messages.badRequestFallback;
      }
      return messages.badRequestFallback;
    }

    if (error.status === 500) {
      return 'Error interno del servidor. Inténtalo de nuevo más tarde.';
    }

    return `Error del servidor (${error.status}). Inténtalo de nuevo.`;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return messages.defaultError;
}
