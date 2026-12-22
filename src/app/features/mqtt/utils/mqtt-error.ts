import { HttpErrorResponse } from '@angular/common/http';

export interface MqttErrorMessages {
  serverErrorFallback: string;
  defaultError: string;
}

export function getMqttErrorMessage(error: unknown, messages: MqttErrorMessages): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Inténtalo de nuevo.';
    }

    if (error.status === 500) {
      if (typeof error.error === 'string' && error.error.trim()) {
        return error.error.trim();
      }

      return messages.serverErrorFallback;
    }

    return `Error del servidor (${error.status}). Inténtalo de nuevo.`;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return messages.defaultError;
}
