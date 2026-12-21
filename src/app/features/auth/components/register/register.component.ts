import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { getAuthErrorMessage } from '../../utils/auth-error';
import { AuthService } from '../../services/auth.service';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss'],
})
export class RegisterComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  private readonly errorMessages = {
    badRequestFallback: 'Datos inválidos o el usuario ya existe.',
    defaultError: 'Error inesperado. Inténtalo de nuevo.',
  };

  username = signal('');
  email = signal('');
  password = signal('');
  isLoading = signal(false);
  error = signal('');
  success = signal('');

  onSubmit(event: Event) {
    event.preventDefault();
    this.register();
  }

  register() {
    const username = this.username().trim();
    const email = this.email().trim();
    const password = this.password();

    if (!username || !email || !password.trim()) {
      this.error.set('Usuario, correo electrónico y contraseña son requeridos.');
      this.success.set('');
      return;
    }

    if (!EMAIL_PATTERN.test(email)) {
      this.error.set('Introduce un correo electrónico válido.');
      this.success.set('');
      return;
    }

    this.isLoading.set(true);
    this.error.set('');
    this.success.set('');

    this.authService
      .register({ username, email, password })
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (data) => {
          const token = this.authService.saveSession(data);
          if (!token) {
            this.authService.clearSession();
            this.error.set('No se recibió un token de autenticación válido.');
            return;
          }

          this.success.set('Registro exitoso. Redirigiendo...');
          this.username.set('');
          this.email.set('');
          this.password.set('');
          void this.router.navigate(['/home']);
        },
        error: (error: unknown) => {
          this.error.set(getAuthErrorMessage(error, this.errorMessages));
        },
      });
  }
}
