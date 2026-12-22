import { of } from 'rxjs';
import { PublishMqttRequest } from '../models/mqtt.models';
import { MqttService } from '../services/mqtt.service';

export const TEST_API_BASE_URL = 'http://api.test/api';

export const MQTT_TOPIC_FIXTURE = 'status/test';
export const MQTT_MESSAGE_FIXTURE = 'hola mundo';
export const MQTT_SUCCESS_RESPONSE = 'MQTT Message Sent';

export const PUBLISH_MQTT_REQUEST_FIXTURE: PublishMqttRequest = {
  topic: MQTT_TOPIC_FIXTURE,
  message: MQTT_MESSAGE_FIXTURE,
};

export function createMqttServiceSpy(): jasmine.SpyObj<MqttService> {
  const spy = jasmine.createSpyObj<MqttService>('MqttService', ['publish']);
  spy.publish.and.returnValue(of(MQTT_SUCCESS_RESPONSE));
  return spy;
}
