import { HttpErrorResponse } from '@angular/common/http';
import { MqttErrorMessages, getMqttErrorMessage } from './mqtt-error';

describe('getMqttErrorMessage', () => {
  const messages: MqttErrorMessages = {
    serverErrorFallback: 'Error interno del servidor. Inténtalo de nuevo más tarde.',
    defaultError: 'No se pudo enviar el mensaje MQTT. Inténtalo de nuevo.',
  };

  it('should return the backend string body for status 500', () => {
    const error = new HttpErrorResponse({
      status: 500,
      error: 'MQTT Error: broker caído',
    });

    expect(getMqttErrorMessage(error, messages)).toBe('MQTT Error: broker caído');
  });

  it('should fall back when the 500 body is empty or whitespace', () => {
    expect(getMqttErrorMessage(new HttpErrorResponse({ status: 500 }), messages)).toBe(
      'Error interno del servidor. Inténtalo de nuevo más tarde.',
    );
    expect(
      getMqttErrorMessage(new HttpErrorResponse({ status: 500, error: '   ' }), messages),
    ).toBe('Error interno del servidor. Inténtalo de nuevo más tarde.');
  });

  it('should return a connection message for status 0', () => {
    const error = new HttpErrorResponse({ status: 0 });

    expect(getMqttErrorMessage(error, messages)).toBe(
      'No se pudo conectar con el servidor. Inténtalo de nuevo.',
    );
  });

  it('should include the status for other HTTP errors', () => {
    const error = new HttpErrorResponse({ status: 403 });

    expect(getMqttErrorMessage(error, messages)).toBe(
      'Error del servidor (403). Inténtalo de nuevo.',
    );
  });

  it('should return the message of a regular Error', () => {
    expect(getMqttErrorMessage(new Error('Fallo de red.'), messages)).toBe('Fallo de red.');
  });

  it('should return the default message for an Error without message or unknown values', () => {
    expect(getMqttErrorMessage(new Error(''), messages)).toBe(
      'No se pudo enviar el mensaje MQTT. Inténtalo de nuevo.',
    );
    expect(getMqttErrorMessage('desconocido', messages)).toBe(
      'No se pudo enviar el mensaje MQTT. Inténtalo de nuevo.',
    );
    expect(getMqttErrorMessage(null, messages)).toBe(
      'No se pudo enviar el mensaje MQTT. Inténtalo de nuevo.',
    );
  });
});
