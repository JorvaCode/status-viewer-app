import { Routes } from '@angular/router';
import { authGuard } from '@features/auth/guards/auth.guard';
import { MqttPublishComponent } from './components/mqtt-publish/mqtt-publish.component';

export const MQTT_ROUTES: Routes = [
  {
    path: '',
    component: MqttPublishComponent,
    title: 'Publicar mensaje MQTT',
    canActivate: [authGuard],
  },
];
