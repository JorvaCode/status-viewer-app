import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_BASE_URL } from '@core/config/api-config';
import { PUBLISH_MQTT_REQUEST_FIXTURE, TEST_API_BASE_URL } from '../testing/mqtt-test-doubles';
import { MqttService } from './mqtt.service';

const PUBLISH_URL = `${TEST_API_BASE_URL}/mqtt/publish`;

describe('MqttService', () => {
  let service: MqttService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MqttService,
        { provide: API_BASE_URL, useValue: TEST_API_BASE_URL },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(MqttService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should POST topic and message as query params to /mqtt/publish with a text response', () => {
    let result: string | undefined;

    service.publish(PUBLISH_MQTT_REQUEST_FIXTURE).subscribe((response) => (result = response));

    const request = httpTesting.expectOne(
      (req) => req.url === PUBLISH_URL && req.params.has('topic') && req.params.has('message'),
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.params.get('topic')).toBe('status/test');
    expect(request.request.params.get('message')).toBe('hola mundo');
    expect(request.request.body).toBeNull();
    expect(request.request.responseType).toBe('text');
    request.flush('MQTT Message Sent');

    expect(result).toBe('MQTT Message Sent');
  });
});
