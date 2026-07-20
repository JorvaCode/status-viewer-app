import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from './auth.service';

@Component({
    selector: 'app-login-page',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.scss']
})
export class LoginComponent {
    private readonly authService = inject(AuthService);

    username = signal('');
    password = signal('');
    isLoading = signal(false);
    error = signal('');
    success = signal('');
    token = signal(localStorage.getItem('jwt') ?? '');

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


        this.authService.login(username, password).subscribe({
            next: (data) => {
                const jwt = data.token ?? data.accessToken ?? data.jwt ?? '';
                if (!jwt) {
                    this.error.set('No se recibió un JWT válido.');
                }
                localStorage.setItem('jwt', jwt);
                this.token.set(jwt);
                this.success.set('Autenticación exitosa. Token almacenado en localStorage.');
                this.username.set('');
                this.password.set('');
            },
            error: (error) => {
                const message = error instanceof Error ? error.message : 'Error de autenticación.';
                this.error.set(message);
            },
            complete: () => {
                this.isLoading.set(false);
            }
        });
    }

    logout() {
        localStorage.removeItem('jwt');
        this.token.set('');
        this.success.set('Sesión cerrada.');
    }
}
