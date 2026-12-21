import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { getAuthErrorMessage } from '../../utils/auth-error';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  private readonly errorMessages = {
    badRequestFallback: 'Credenciales inválidas.',
    defaultError: 'Error de autenticación.',
  };

  username = signal('');
  password = signal('');
  isLoading = signal(false);
  error = signal('');
  success = signal('');
  token = signal(this.authService.getToken());

  readonly isLoggedIn = computed(() => !!this.token());

  onSubmit(event: Event) {
    event.preventDefault();
    this.login(this.username(), this.password());
  }

  login(username: string, password: string) {
    if (!username.trim() || !password.trim()) {
      this.error.set('Usuario y contraseña son requeridos.');
      this.success.set('');
      return;
    }

    this.isLoading.set(true);
    this.error.set('');
    this.success.set('');

    this.authService
      .login(username, password)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (data) => {
          const jwt = this.authService.saveSession(data);
          if (!jwt) {
            this.authService.clearSession();
            this.error.set('No se recibió un JWT válido.');
            return;
          }

          this.token.set(jwt);
          this.success.set('Autenticación exitosa. Redirigiendo...');
          this.username.set('');
          this.password.set('');
          void this.router.navigate(['/home']);
        },
        error: (error: unknown) => {
          this.error.set(getAuthErrorMessage(error, this.errorMessages));
        },
      });
  }

  logout() {
    this.authService.clearSession();
    this.token.set('');
    this.success.set('Sesión cerrada.');
  }
}
