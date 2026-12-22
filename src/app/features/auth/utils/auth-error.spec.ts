import { HttpErrorResponse } from '@angular/common/http';
import { AuthErrorMessages, getAuthErrorMessage } from './auth-error';

describe('getAuthErrorMessage', () => {
  const messages: AuthErrorMessages = {
    badRequestFallback: 'Solicitud inválida.',
    defaultError: 'Error por defecto.',
  };

  it('should return a connection message for status 0', () => {
    const error = new HttpErrorResponse({ status: 0 });

    expect(getAuthErrorMessage(error, messages)).toBe(
      'No se pudo conectar con el servidor. Inténtalo de nuevo.',
    );
  });

  it('should return the backend string body for status 400', () => {
    const error = new HttpErrorResponse({ status: 400, error: 'El usuario ya existe.' });

    expect(getAuthErrorMessage(error, messages)).toBe('El usuario ya existe.');
  });

  it('should fall back when the 400 body is a whitespace string', () => {
    const error = new HttpErrorResponse({ status: 400, error: '   ' });

    expect(getAuthErrorMessage(error, messages)).toBe('Solicitud inválida.');
  });

  it('should return message from a 400 object body', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { message: 'Datos inválidos.', error: 'Bad Request' },
    });

    expect(getAuthErrorMessage(error, messages)).toBe('Datos inválidos.');
  });

  it('should return error from a 400 object body when message is absent', () => {
    const error = new HttpErrorResponse({ status: 400, error: { error: 'Usuario duplicado.' } });

    expect(getAuthErrorMessage(error, messages)).toBe('Usuario duplicado.');
  });

  it('should fall back when the 400 body is empty', () => {
    const error = new HttpErrorResponse({ status: 400, error: null });

    expect(getAuthErrorMessage(error, messages)).toBe('Solicitud inválida.');
  });

  it('should fall back when the 400 object body has neither message nor error', () => {
    const error = new HttpErrorResponse({ status: 400, error: {} });

    expect(getAuthErrorMessage(error, messages)).toBe('Solicitud inválida.');
  });

  it('should return a generic server message for status 500', () => {
    const error = new HttpErrorResponse({ status: 500 });

    expect(getAuthErrorMessage(error, messages)).toBe(
      'Error interno del servidor. Inténtalo de nuevo más tarde.',
    );
  });

  it('should include the status for other HTTP errors', () => {
    const error = new HttpErrorResponse({ status: 403 });

    expect(getAuthErrorMessage(error, messages)).toBe(
      'Error del servidor (403). Inténtalo de nuevo.',
    );
  });

  it('should return the message of a regular Error', () => {
    expect(getAuthErrorMessage(new Error('Fallo de red.'), messages)).toBe('Fallo de red.');
  });

  it('should return the default message for an Error without message or unknown values', () => {
    expect(getAuthErrorMessage(new Error(''), messages)).toBe('Error por defecto.');
    expect(getAuthErrorMessage('desconocido', messages)).toBe('Error por defecto.');
    expect(getAuthErrorMessage(null, messages)).toBe('Error por defecto.');
  });
});
