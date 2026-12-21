import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { RegisterComponent } from './register.component';
import { AuthResponse } from '../../models/auth.models';
import { AuthService } from '../../services/auth.service';
import {
  REGISTER_REQUEST_FIXTURE,
  createAuthResponse,
  createAuthServiceSpy,
  createRouterSpy,
} from '../../testing/auth-test-doubles';

describe('RegisterComponent', () => {
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    authServiceSpy = createAuthServiceSpy();
    routerSpy = createRouterSpy();

    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
    })
      .overrideComponent(RegisterComponent, { set: { imports: [CommonModule] } })
      .compileComponents();
  });

  function createComponent() {
    const fixture = TestBed.createComponent(RegisterComponent);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance };
  }

  function fillValidForm(component: RegisterComponent) {
    component.username.set(REGISTER_REQUEST_FIXTURE.username);
    component.email.set(REGISTER_REQUEST_FIXTURE.email);
    component.password.set(REGISTER_REQUEST_FIXTURE.password);
  }

  it('should render the register form with username, email and password fields', () => {
    const { fixture } = createComponent();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('#register-username')).toBeTruthy();
    expect(element.querySelector('#register-email')).toBeTruthy();
    expect(element.querySelector('#register-password')).toBeTruthy();
  });

  it('should require all fields before sending the request', () => {
    const { component } = createComponent();

    component.register();

    expect(component.error()).toBe('Usuario, correo electrónico y contraseña son requeridos.');
    expect(component.success()).toBe('');
    expect(authServiceSpy.register).not.toHaveBeenCalled();
  });

  it('should validate the email format before sending the request', () => {
    const { component } = createComponent();
    component.username.set('laura');
    component.email.set('correo-invalido');
    component.password.set('secreta');

    component.register();

    expect(component.error()).toBe('Introduce un correo electrónico válido.');
    expect(authServiceSpy.register).not.toHaveBeenCalled();
  });

  it('should prevent the default submit event and delegate to register', () => {
    const { component } = createComponent();
    const registerSpy = spyOn(component, 'register');
    const event = { preventDefault: jasmine.createSpy('preventDefault') } as unknown as Event;

    component.onSubmit(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(registerSpy).toHaveBeenCalled();
  });

  it('should show a loading state while the register request is pending', () => {
    const response$ = new Subject<AuthResponse>();
    authServiceSpy.register.and.returnValue(response$.asObservable());
    const { fixture, component } = createComponent();
    fillValidForm(component);

    component.register();
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    expect(component.isLoading()).toBeTrue();
    expect(button.disabled).toBeTrue();
    expect(button.textContent).toContain('Registrando...');
  });

  it('should trim username and email and send the expected payload', () => {
    authServiceSpy.register.and.returnValue(of(createAuthResponse()));
    authServiceSpy.saveSession.and.returnValue('token-123');
    const { component } = createComponent();
    component.username.set('  laura  ');
    component.email.set('  laura@example.com  ');
    component.password.set('secreta');

    component.register();

    expect(authServiceSpy.register).toHaveBeenCalledWith(REGISTER_REQUEST_FIXTURE);
  });

  it('should register the user, store the session and navigate to home', () => {
    const response = createAuthResponse();
    authServiceSpy.register.and.returnValue(of(response));
    authServiceSpy.saveSession.and.returnValue('token-123');
    const { component } = createComponent();
    fillValidForm(component);

    component.register();

    expect(authServiceSpy.register).toHaveBeenCalledWith(REGISTER_REQUEST_FIXTURE);
    expect(authServiceSpy.saveSession).toHaveBeenCalledWith(response);
    expect(component.success()).toBe('Registro exitoso. Redirigiendo...');
    expect(component.username()).toBe('');
    expect(component.email()).toBe('');
    expect(component.password()).toBe('');
    expect(component.isLoading()).toBeFalse();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/home']);
  });

  it('should reject a response without a token and clear the session', () => {
    authServiceSpy.register.and.returnValue(of(createAuthResponse({ accessToken: undefined })));
    authServiceSpy.saveSession.and.returnValue('');
    const { component } = createComponent();
    fillValidForm(component);

    component.register();

    expect(authServiceSpy.clearSession).toHaveBeenCalled();
    expect(component.error()).toBe('No se recibió un token de autenticación válido.');
    expect(component.success()).toBe('');
    expect(component.isLoading()).toBeFalse();
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });

  it('should show the backend message on a 400 response', () => {
    authServiceSpy.register.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { message: 'El usuario ya existe.' },
          }),
      ),
    );
    const { fixture, component } = createComponent();
    fillValidForm(component);

    component.register();
    fixture.detectChanges();

    expect(component.error()).toBe('El usuario ya existe.');
    expect(component.isLoading()).toBeFalse();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent,
    ).toContain('El usuario ya existe.');
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });

  it('should show a generic message on a 500 response', () => {
    authServiceSpy.register.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    const { component } = createComponent();
    fillValidForm(component);

    component.register();

    expect(component.error()).toBe('Error interno del servidor. Inténtalo de nuevo más tarde.');
    expect(component.isLoading()).toBeFalse();
  });
});
