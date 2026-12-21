import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthResponse } from '../../models/auth.models';
import { AuthService } from '../../services/auth.service';
import {
  createAuthResponse,
  createAuthServiceSpy,
  createRouterSpy,
} from '../../testing/auth-test-doubles';

describe('LoginComponent', () => {
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    authServiceSpy = createAuthServiceSpy();
    routerSpy = createRouterSpy();

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
    })
      .overrideComponent(LoginComponent, { set: { imports: [CommonModule] } })
      .compileComponents();
  });

  function createComponent() {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance };
  }

  it('should start with an empty form when there is no stored token', () => {
    const { fixture, component } = createComponent();
    const element = fixture.nativeElement as HTMLElement;

    expect(component.isLoggedIn()).toBeFalse();
    expect(element.querySelector('#username')).toBeTruthy();
    expect(element.querySelector('#password')).toBeTruthy();
  });

  it('should derive isLoggedIn from the token returned by AuthService', () => {
    authServiceSpy.getToken.and.returnValue('token-inicial');

    const { fixture, component } = createComponent();

    expect(component.token()).toBe('token-inicial');
    expect(component.isLoggedIn()).toBeTrue();
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('should prevent the default submit event and validate required fields', () => {
    const { component } = createComponent();
    const event = { preventDefault: jasmine.createSpy('preventDefault') } as unknown as Event;
    component.username.set('  ');
    component.password.set('');

    component.onSubmit(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(component.error()).toBe('Usuario y contraseña son requeridos.');
    expect(component.success()).toBe('');
    expect(authServiceSpy.login).not.toHaveBeenCalled();
  });

  it('should show a loading state while the login request is pending', () => {
    const response$ = new Subject<AuthResponse>();
    authServiceSpy.login.and.returnValue(response$.asObservable());
    const { fixture, component } = createComponent();

    component.login('laura', 'secreta');
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    expect(component.isLoading()).toBeTrue();
    expect(button.disabled).toBeTrue();
    expect(button.textContent).toContain('Entrando...');
  });

  it('should log in, persist the session and navigate to home', () => {
    const response = createAuthResponse();
    authServiceSpy.login.and.returnValue(of(response));
    authServiceSpy.saveSession.and.returnValue('token-123');
    const { component } = createComponent();
    component.username.set('laura');
    component.password.set('secreta');

    component.login('laura', 'secreta');

    expect(authServiceSpy.login).toHaveBeenCalledWith('laura', 'secreta');
    expect(authServiceSpy.saveSession).toHaveBeenCalledWith(response);
    expect(component.token()).toBe('token-123');
    expect(component.isLoggedIn()).toBeTrue();
    expect(component.success()).toBe('Autenticación exitosa. Redirigiendo...');
    expect(component.username()).toBe('');
    expect(component.password()).toBe('');
    expect(component.isLoading()).toBeFalse();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/home']);
  });

  it('should reject a response without a token and clear the session', () => {
    authServiceSpy.login.and.returnValue(of(createAuthResponse({ accessToken: undefined })));
    authServiceSpy.saveSession.and.returnValue('');
    const { component } = createComponent();

    component.login('laura', 'secreta');

    expect(authServiceSpy.clearSession).toHaveBeenCalled();
    expect(component.error()).toBe('No se recibió un JWT válido.');
    expect(component.success()).toBe('');
    expect(component.isLoading()).toBeFalse();
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });

  it('should show the backend message when login fails with 400', () => {
    authServiceSpy.login.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({ status: 400, error: { message: 'Credenciales incorrectas.' } }),
      ),
    );
    const { fixture, component } = createComponent();

    component.login('laura', 'secreta');
    fixture.detectChanges();

    expect(component.error()).toBe('Credenciales incorrectas.');
    expect(component.isLoading()).toBeFalse();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent,
    ).toContain('Credenciales incorrectas.');
    expect(routerSpy.navigate).not.toHaveBeenCalled();
  });

  it('should show a generic message when login fails with 500', () => {
    authServiceSpy.login.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const { component } = createComponent();

    component.login('laura', 'secreta');

    expect(component.error()).toBe('Error interno del servidor. Inténtalo de nuevo más tarde.');
    expect(component.isLoading()).toBeFalse();
  });

  it('should clear the session and update state on logout', () => {
    authServiceSpy.getToken.and.returnValue('token-inicial');
    const { component } = createComponent();

    component.logout();

    expect(authServiceSpy.clearSession).toHaveBeenCalled();
    expect(component.token()).toBe('');
    expect(component.isLoggedIn()).toBeFalse();
    expect(component.success()).toBe('Sesión cerrada.');
  });
});
