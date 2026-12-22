import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthUser } from '@features/auth/models/auth.models';
import { AuthService } from '@features/auth/services/auth.service';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  token = signal(this.authService.getToken());
  user = signal<AuthUser | null>(this.authService.getUser());

  logout() {
    this.authService.clearSession();
    this.token.set('');
    this.user.set(null);
    void this.router.navigate(['/login']);
  }
}
