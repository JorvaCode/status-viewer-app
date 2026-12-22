import { Component, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { MqttService } from '../../services/mqtt.service';
import { getMqttErrorMessage } from '../../utils/mqtt-error';

const MAX_MESSAGE_LENGTH = 500;

@Component({
  selector: 'app-mqtt-publish-page',
  standalone: true,
  templateUrl: './mqtt-publish.component.html',
  styleUrls: ['./mqtt-publish.component.scss'],
})
export class MqttPublishComponent {
  private readonly mqttService = inject(MqttService);

  private readonly errorMessages = {
    serverErrorFallback: 'Error interno del servidor. Inténtalo de nuevo más tarde.',
    defaultError: 'No se pudo enviar el mensaje MQTT. Inténtalo de nuevo.',
  };

  topic = signal('');
  message = signal('');
  isLoading = signal(false);
  error = signal('');
  success = signal('');

  onSubmit(event: Event) {
    event.preventDefault();
    this.publish();
  }

  publish() {
    const topic = this.topic().trim();
    const message = this.message().trim();

    if (!topic || !message) {
      this.error.set('El topic y el mensaje son requeridos.');
      this.success.set('');
      return;
    }

    if (/\s/.test(topic)) {
      this.error.set('El topic no puede contener espacios.');
      this.success.set('');
      return;
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      this.error.set('El mensaje no puede superar los 500 caracteres.');
      this.success.set('');
      return;
    }

    this.isLoading.set(true);
    this.error.set('');
    this.success.set('');

    this.mqttService
      .publish({ topic, message })
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => {
          this.success.set('Mensaje MQTT enviado correctamente.');
          this.message.set('');
        },
        error: (error: unknown) => {
          this.error.set(getMqttErrorMessage(error, this.errorMessages));
        },
      });
  }
}
