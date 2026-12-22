import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import { MqttService } from '../../services/mqtt.service';
import { MQTT_SUCCESS_RESPONSE, createMqttServiceSpy } from '../../testing/mqtt-test-doubles';
import { MqttPublishComponent } from './mqtt-publish.component';

describe('MqttPublishComponent', () => {
  let mqttServiceSpy: jasmine.SpyObj<MqttService>;

  beforeEach(async () => {
    mqttServiceSpy = createMqttServiceSpy();

    await TestBed.configureTestingModule({
      imports: [MqttPublishComponent],
      providers: [{ provide: MqttService, useValue: mqttServiceSpy }],
    }).compileComponents();
  });

  function createComponent() {
    const fixture = TestBed.createComponent(MqttPublishComponent);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance };
  }

  it('should render the topic input and message textarea with labels', () => {
    const { fixture } = createComponent();
    const element = fixture.nativeElement as HTMLElement;

    const topicInput = element.querySelector('#mqtt-topic') as HTMLInputElement;
    const messageTextarea = element.querySelector('#mqtt-message') as HTMLTextAreaElement;
    const submitButton = element.querySelector('button[type="submit"]') as HTMLButtonElement;

    expect(topicInput).toBeTruthy();
    expect(topicInput.getAttribute('type')).toBe('text');
    expect(topicInput.getAttribute('autocomplete')).toBe('off');
    expect(topicInput.hasAttribute('required')).toBeTrue();
    expect(element.querySelector('label[for="mqtt-topic"]')?.textContent).toContain('Topic');
    expect(messageTextarea).toBeTruthy();
    expect(messageTextarea.tagName).toBe('TEXTAREA');
    expect(messageTextarea.getAttribute('autocomplete')).toBe('off');
    expect(messageTextarea.hasAttribute('required')).toBeTrue();
    expect(element.querySelector('label[for="mqtt-message"]')?.textContent).toContain('Mensaje');
    expect(
      (element.querySelector('form') as HTMLFormElement).hasAttribute('novalidate'),
    ).toBeTrue();
    expect(submitButton.disabled).toBeFalse();
    expect(submitButton.textContent).toContain('Enviar');
    expect(element.querySelector('[role="alert"]')).toBeNull();
    expect(element.querySelector('[role="status"]')).toBeNull();
  });

  it('should validate required topic and message', () => {
    const { fixture, component } = createComponent();
    const element = fixture.nativeElement as HTMLElement;

    component.topic.set('status/test');
    component.message.set('   ');
    component.publish();
    fixture.detectChanges();

    expect(component.error()).toBe('El topic y el mensaje son requeridos.');
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'El topic y el mensaje son requeridos.',
    );
    expect(mqttServiceSpy.publish).not.toHaveBeenCalled();

    component.topic.set('   ');
    component.message.set('hola mundo');
    component.publish();
    fixture.detectChanges();

    expect(component.error()).toBe('El topic y el mensaje son requeridos.');
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'El topic y el mensaje son requeridos.',
    );
    expect(mqttServiceSpy.publish).not.toHaveBeenCalled();
  });

  it('should reject topics containing whitespace', () => {
    const { fixture, component } = createComponent();
    const element = fixture.nativeElement as HTMLElement;

    component.topic.set('status test');
    component.message.set('hola mundo');
    component.publish();
    fixture.detectChanges();

    expect(component.error()).toBe('El topic no puede contener espacios.');
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'El topic no puede contener espacios.',
    );
    expect(mqttServiceSpy.publish).not.toHaveBeenCalled();
  });

  it('should reject messages longer than 500 characters', () => {
    const { fixture, component } = createComponent();
    const element = fixture.nativeElement as HTMLElement;

    component.topic.set('status/test');
    component.message.set('a'.repeat(501));
    component.publish();
    fixture.detectChanges();

    expect(component.error()).toBe('El mensaje no puede superar los 500 caracteres.');
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'El mensaje no puede superar los 500 caracteres.',
    );
    expect(mqttServiceSpy.publish).not.toHaveBeenCalled();
  });

  it('should show a loading state and send trimmed values', () => {
    const response$ = new Subject<string>();
    mqttServiceSpy.publish.and.returnValue(response$.asObservable());
    const { fixture, component } = createComponent();

    component.topic.set('  status/test  ');
    component.message.set('  hola mundo  ');
    component.publish();
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    expect(component.isLoading()).toBeTrue();
    expect(button.disabled).toBeTrue();
    expect(button.textContent).toContain('Enviando...');
    expect(button.querySelector('.spinner-border[aria-hidden="true"]')).toBeTruthy();
    expect(mqttServiceSpy.publish).toHaveBeenCalledTimes(1);
    expect(mqttServiceSpy.publish).toHaveBeenCalledWith({
      topic: 'status/test',
      message: 'hola mundo',
    });

    response$.complete();
  });

  it('should prevent the default submit event and publish the form values', () => {
    mqttServiceSpy.publish.and.returnValue(of(MQTT_SUCCESS_RESPONSE));
    const { component } = createComponent();
    const preventDefault = jasmine.createSpy('preventDefault');
    const event = { preventDefault } as unknown as Event;

    component.topic.set('  status/test  ');
    component.message.set('  hola mundo  ');

    component.onSubmit(event);

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(mqttServiceSpy.publish).toHaveBeenCalledOnceWith({
      topic: 'status/test',
      message: 'hola mundo',
    });
  });

  it('should show success, clear message and keep topic', () => {
    mqttServiceSpy.publish.and.returnValue(of(MQTT_SUCCESS_RESPONSE));
    const { fixture, component } = createComponent();
    const element = fixture.nativeElement as HTMLElement;

    component.topic.set('status/test');
    component.message.set('hola mundo');
    component.publish();
    fixture.detectChanges();

    const topicInput = element.querySelector('#mqtt-topic') as HTMLInputElement;
    const messageTextarea = element.querySelector('#mqtt-message') as HTMLTextAreaElement;
    expect(element.querySelector('[role="status"]')?.textContent).toContain(
      'Mensaje MQTT enviado correctamente.',
    );
    expect(component.message()).toBe('');
    expect(messageTextarea.value).toBe('');
    expect(component.topic()).toBe('status/test');
    expect(topicInput.value).toBe('status/test');
    expect(component.isLoading()).toBeFalse();
    expect(component.error()).toBe('');
  });

  it('should show the backend error and keep the form values', () => {
    mqttServiceSpy.publish.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 500,
            error: 'MQTT Error: broker caído',
          }),
      ),
    );
    const { fixture, component } = createComponent();
    const element = fixture.nativeElement as HTMLElement;

    component.topic.set('status/test');
    component.message.set('hola mundo');
    component.publish();
    fixture.detectChanges();

    const topicInput = element.querySelector('#mqtt-topic') as HTMLInputElement;
    const messageTextarea = element.querySelector('#mqtt-message') as HTMLTextAreaElement;
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'MQTT Error: broker caído',
    );
    expect(component.topic()).toBe('status/test');
    expect(component.message()).toBe('hola mundo');
    expect(topicInput.value).toBe('status/test');
    expect(messageTextarea.value).toBe('hola mundo');
    expect(component.isLoading()).toBeFalse();
    expect(component.success()).toBe('');
  });
});
