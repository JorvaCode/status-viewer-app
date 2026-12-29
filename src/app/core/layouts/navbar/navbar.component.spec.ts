import { TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthUser } from '@features/auth/models/auth.models';
import { AuthService } from '@features/auth/services/auth.service';
import {
  AUTH_USER_FIXTURE,
  AuthServiceSpy,
  createAuthServiceSpy,
  createRouterSpy,
} from '@features/auth/testing/auth-test-doubles';
import { NavbarComponent } from './navbar.component';

describe('NavbarComponent', () => {
  let authServiceSpy: AuthServiceSpy;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    authServiceSpy = createAuthServiceSpy() as unknown as AuthServiceSpy;
    routerSpy = createRouterSpy();

    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
    })
      .overrideComponent(NavbarComponent, { set: { imports: [CommonModule] } })
      .compileComponents();
  });

  function createComponent() {
    const fixture = TestBed.createComponent(NavbarComponent);
    fixture.detectChanges();
    return {
      fixture,
      component: fixture.componentInstance,
      element: fixture.nativeElement as HTMLElement,
    };
  }

  it('should render a Bootstrap navbar with brand, toggler and navigation links', () => {
    const { element } = createComponent();
    const nav = element.querySelector('nav') as HTMLElement;
    const brand = element.querySelector('a.navbar-brand') as HTMLAnchorElement;
    const toggler = element.querySelector('button.navbar-toggler') as HTMLButtonElement;
    const mainNav = element.querySelector('#main-navbar') as HTMLElement;
    const homeLink = element.querySelector('a[routerLink="/home"].nav-link') as HTMLAnchorElement;
    const mqttLink = element.querySelector('a[routerLink="/mqtt"].nav-link') as HTMLAnchorElement;

    expect(nav).toBeTruthy();
    expect(nav.classList).toContain('navbar');
    expect(nav.classList).toContain('navbar-expand-lg');
    expect(nav.classList).toContain('navbar-dark');
    expect(nav.classList).toContain('bg-dark');
    expect(nav.getAttribute('aria-label')).toBe('Navegación principal');

    expect(brand.textContent).toContain('Status Viewer');
    expect(brand.getAttribute('routerLink')).toBe('/home');

    expect(toggler.getAttribute('aria-label')).toBe('Abrir menú de navegación');
    expect(toggler.getAttribute('aria-controls')).toBe('main-navbar');
    expect(toggler.getAttribute('aria-expanded')).toBe('false');

    expect(mainNav.classList).toContain('collapse');
    expect(mainNav.classList).toContain('navbar-collapse');
    expect(mainNav.classList).not.toContain('show');

    expect(homeLink.textContent).toContain('Home');
    expect(mqttLink.textContent).toContain('MQTT');
  });

  it('should show the login link when there is no session', () => {
    const { element } = createComponent();
    const loginLink = element.querySelector('a[routerLink="/login"].nav-link') as HTMLAnchorElement;

    expect(loginLink).toBeTruthy();
    expect(loginLink.textContent).toContain('Iniciar sesión');
    expect(element.querySelector('button.dropdown-toggle')).toBeNull();
    expect(element.querySelector('.dropdown-menu')).toBeNull();
    expect(element.textContent).not.toContain('Cerrar sesión');
  });

  it('should show the username and logout action when there is a session', () => {
    authServiceSpy.isLoggedIn.and.returnValue(true);
    authServiceSpy.currentUser.and.returnValue(AUTH_USER_FIXTURE);
    const { fixture, component, element } = createComponent();

    const userButton = element.querySelector('button.dropdown-toggle') as HTMLButtonElement;
    expect(userButton).toBeTruthy();
    expect(userButton.textContent).toContain('laura');
    expect(element.querySelector('a[routerLink="/login"]')).toBeNull();
    expect(element.textContent).not.toContain('Iniciar sesión');
    expect(element.querySelector('.dropdown-menu')).toBeNull();

    userButton.click();
    fixture.detectChanges();

    const menu = element.querySelector('.dropdown-menu.dropdown-menu-end') as HTMLElement;
    expect(menu).toBeTruthy();
    const logoutButton = menu.querySelector('button.dropdown-item') as HTMLButtonElement;
    expect(logoutButton).toBeTruthy();
    expect(logoutButton.textContent).toContain('Cerrar sesión');

    component.toggleMenu();
    fixture.detectChanges();
    logoutButton.click();
    fixture.detectChanges();

    expect(authServiceSpy.clearSession).toHaveBeenCalled();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
    expect(component.isMenuOpen()).toBeFalse();
    expect(component.isUserMenuOpen()).toBeFalse();
  });

  it('should toggle the hamburger menu and update aria-expanded', () => {
    const { fixture, component, element } = createComponent();
    const toggler = element.querySelector('button.navbar-toggler') as HTMLButtonElement;
    const mainNav = element.querySelector('#main-navbar') as HTMLElement;

    toggler.click();
    fixture.detectChanges();

    expect(component.isMenuOpen()).toBeTrue();
    expect(toggler.getAttribute('aria-expanded')).toBe('true');
    expect(mainNav.classList).toContain('show');

    toggler.click();
    fixture.detectChanges();

    expect(component.isMenuOpen()).toBeFalse();
    expect(toggler.getAttribute('aria-expanded')).toBe('false');
    expect(mainNav.classList).not.toContain('show');
  });

  it('should close the menus when a navigation link is clicked', () => {
    authServiceSpy.isLoggedIn.and.returnValue(true);
    authServiceSpy.currentUser.and.returnValue(AUTH_USER_FIXTURE);
    const { fixture, component, element } = createComponent();

    component.toggleMenu();
    component.toggleUserMenu();
    fixture.detectChanges();
    expect(component.isMenuOpen()).toBeTrue();
    expect(component.isUserMenuOpen()).toBeTrue();

    const mqttLink = element.querySelector('a[routerLink="/mqtt"].nav-link') as HTMLAnchorElement;
    mqttLink.click();
    fixture.detectChanges();

    expect(component.isMenuOpen()).toBeFalse();
    expect(component.isUserMenuOpen()).toBeFalse();
  });

  it('should toggle the user dropdown open and closed', () => {
    authServiceSpy.isLoggedIn.and.returnValue(true);
    authServiceSpy.currentUser.and.returnValue(AUTH_USER_FIXTURE);
    const { fixture, component, element } = createComponent();
    const userButton = element.querySelector('button.dropdown-toggle') as HTMLButtonElement;

    expect(userButton.getAttribute('aria-expanded')).toBe('false');
    expect(element.querySelector('.dropdown-menu')).toBeNull();

    userButton.click();
    fixture.detectChanges();

    expect(component.isUserMenuOpen()).toBeTrue();
    expect(userButton.getAttribute('aria-expanded')).toBe('true');
    expect(element.querySelector('.dropdown-menu.dropdown-menu-end')).toBeTruthy();

    userButton.click();
    fixture.detectChanges();

    expect(component.isUserMenuOpen()).toBeFalse();
    expect(userButton.getAttribute('aria-expanded')).toBe('false');
    expect(element.querySelector('.dropdown-menu')).toBeNull();
  });

  it('should fall back to email and then Usuario when username is missing', () => {
    authServiceSpy.isLoggedIn.and.returnValue(true);

    function renderWithUser(user: AuthUser | null): HTMLElement {
      authServiceSpy.currentUser.and.returnValue(user);
      const fixture = TestBed.createComponent(NavbarComponent);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    }

    const emailElement = renderWithUser({ id: 1, email: '  laura@example.com  ' });
    expect(emailElement.querySelector('button.dropdown-toggle')?.textContent).toContain(
      'laura@example.com',
    );

    const blankElement = renderWithUser({ username: '   ', email: '   ' });
    expect(blankElement.querySelector('button.dropdown-toggle')?.textContent).toContain('Usuario');

    const noUserElement = renderWithUser(null);
    expect(noUserElement.querySelector('button.dropdown-toggle')?.textContent).toContain('Usuario');
  });
});
