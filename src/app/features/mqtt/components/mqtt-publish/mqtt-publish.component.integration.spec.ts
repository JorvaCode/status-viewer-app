import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '@app/app.routes';
import { API_BASE_URL } from '@core/config/api-config';
import { authInterceptor } from '@core/interceptors/auth.interceptor';
import { BROWSER_STORAGE } from '@core/storage/storage-adapter';
import { InMemoryStorageAdapter } from '@core/storage/testing/in-memory-storage';
import { AUTH_USER_FIXTURE } from '@features/auth/testing/auth-test-doubles';
import {
  MQTT_MESSAGE_FIXTURE,
  MQTT_SUCCESS_RESPONSE,
  MQTT_TOPIC_FIXTURE,
  TEST_API_BASE_URL,
} from '../../testing/mqtt-test-doubles';
import { MqttPublishComponent } from './mqtt-publish.component';

const PUBLISH_URL = `${TEST_API_BASE_URL}/mqtt/publish`;

describe('MqttPublishComponent integration', () => {
  let harness: RouterTestingHarness;
  let httpTesting: HttpTestingController;
  let router: Router;
  let storage: InMemoryStorageAdapter;

  beforeEach(async () => {
    storage = new InMemoryStorageAdapter();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideLocationMocks(),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: BROWSER_STORAGE, useValue: storage },
        { provide: API_BASE_URL, useValue: TEST_API_BASE_URL },
      ],
    });

    harness = await RouterTestingHarness.create();
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  function authenticate(): void {
    storage.setItem('jwt', 'token-123');
    storage.setItem('user', JSON.stringify(AUTH_USER_FIXTURE));
  }

  function fillAndSubmitPublishForm(topic: string, message: string): void {
    const root = harness.routeNativeElement as HTMLElement;
    const topicInput = root.querySelector('#mqtt-topic') as HTMLInputElement;
    const messageTextarea = root.querySelector('#mqtt-message') as HTMLTextAreaElement;
    const form = root.querySelector('form') as HTMLFormElement;

    topicInput.value = topic;
    topicInput.dispatchEvent(new Event('input'));
    messageTextarea.value = message;
    messageTextarea.dispatchEvent(new Event('input'));
    harness.detectChanges();
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    harness.detectChanges();
  }

  it('should redirect unauthenticated users to login', async () => {
    await harness.navigateByUrl('/mqtt');
    harness.detectChanges();

    const root = harness.routeNativeElement as HTMLElement;
    expect(router.url).toBe('/login');
    expect(root.querySelector('app-mqtt-publish-page')).toBeNull();
    expect(root.textContent).toContain('Iniciar sesión');
  });

  it('should publish a message and show success feedback', async () => {
    authenticate();

    await harness.navigateByUrl('/mqtt', MqttPublishComponent);
    fillAndSubmitPublishForm(MQTT_TOPIC_FIXTURE, MQTT_MESSAGE_FIXTURE);

    const request = httpTesting.expectOne((req) => req.url === PUBLISH_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Authorization')).toBe('Bearer token-123');
    expect(request.request.params.get('topic')).toBe(MQTT_TOPIC_FIXTURE);
    expect(request.request.params.get('message')).toBe(MQTT_MESSAGE_FIXTURE);
    expect(request.request.body).toBeNull();
    request.flush(MQTT_SUCCESS_RESPONSE);
    await harness.fixture.whenStable();
    harness.detectChanges();

    const root = harness.routeNativeElement as HTMLElement;
    const topicInput = root.querySelector('#mqtt-topic') as HTMLInputElement;
    const messageTextarea = root.querySelector('#mqtt-message') as HTMLTextAreaElement;
    const submitButton = root.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(router.url).toBe('/mqtt');
    expect(root.querySelector('[role="status"]')?.textContent).toContain(
      'Mensaje MQTT enviado correctamente.',
    );
    expect(topicInput.value).toBe(MQTT_TOPIC_FIXTURE);
    expect(messageTextarea.value).toBe('');
    expect(submitButton.disabled).toBeFalse();
  });

  it('should show backend errors without leaving the page', async () => {
    authenticate();

    await harness.navigateByUrl('/mqtt', MqttPublishComponent);
    fillAndSubmitPublishForm(MQTT_TOPIC_FIXTURE, MQTT_MESSAGE_FIXTURE);

    const request = httpTesting.expectOne((req) => req.url === PUBLISH_URL);
    request.flush('MQTT Error: broker caído', {
      status: 500,
      statusText: 'Internal Server Error',
    });
    await harness.fixture.whenStable();
    harness.detectChanges();

    const root = harness.routeNativeElement as HTMLElement;
    const topicInput = root.querySelector('#mqtt-topic') as HTMLInputElement;
    const messageTextarea = root.querySelector('#mqtt-message') as HTMLTextAreaElement;
    expect(router.url).toBe('/mqtt');
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('MQTT Error: broker caído');
    expect(topicInput.value).toBe(MQTT_TOPIC_FIXTURE);
    expect(messageTextarea.value).toBe(MQTT_MESSAGE_FIXTURE);
    expect(storage.getItem('jwt')).toBe('token-123');
    expect(storage.getItem('user')).toBe(JSON.stringify(AUTH_USER_FIXTURE));
  });
});
