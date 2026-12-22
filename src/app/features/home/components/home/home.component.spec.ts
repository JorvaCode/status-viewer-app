import { TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '@features/auth/services/auth.service';
import {
  AUTH_USER_FIXTURE,
  createAuthServiceSpy,
  createRouterSpy,
} from '@features/auth/testing/auth-test-doubles';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    authServiceSpy = createAuthServiceSpy();
    routerSpy = createRouterSpy();

    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
    })
      .overrideComponent(HomeComponent, { set: { imports: [CommonModule] } })
      .compileComponents();
  });

  it('should initialize token and user from AuthService', () => {
    authServiceSpy.getToken.and.returnValue('token-123');
    authServiceSpy.getUser.and.returnValue(AUTH_USER_FIXTURE);

    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const element = fixture.nativeElement as HTMLElement;

    expect(component.token()).toBe('token-123');
    expect(component.user()).toEqual(AUTH_USER_FIXTURE);
    expect(element.textContent).toContain('laura');
    expect(element.textContent).toContain('laura@example.com');
    expect(element.textContent).toContain('token-123');
  });

  it('should clear the session, reset state and navigate to login on logout', () => {
    authServiceSpy.getToken.and.returnValue('token-123');
    authServiceSpy.getUser.and.returnValue(AUTH_USER_FIXTURE);
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.logout();

    expect(authServiceSpy.clearSession).toHaveBeenCalled();
    expect(component.token()).toBe('');
    expect(component.user()).toBeNull();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
  });
});
