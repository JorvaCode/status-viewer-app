import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '@features/auth/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
})
export class NavbarComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly currentUser = this.authService.currentUser;
  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly isMenuOpen = signal(false);
  readonly isUserMenuOpen = signal(false);

  readonly displayName = computed(() => {
    const user = this.currentUser();
    const username = user?.username?.trim();
    if (username) {
      return username;
    }

    const email = user?.email?.trim();
    if (email) {
      return email;
    }

    return 'Usuario';
  });

  toggleMenu(): void {
    this.isMenuOpen.update((open) => !open);
  }

  toggleUserMenu(): void {
    this.isUserMenuOpen.update((open) => !open);
  }

  closeMenus(): void {
    this.isMenuOpen.set(false);
    this.isUserMenuOpen.set(false);
  }

  logout(): void {
    this.authService.clearSession();
    this.closeMenus();
    void this.router.navigate(['/login']);
  }
}
