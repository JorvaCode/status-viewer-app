import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { AuthService } from './auth.service';

@Component({
    selector: 'login-page',
    standalone: true,
    imports: [CommonModule, HttpClientModule],
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.scss']
})
export class LoginComponent {
    username = signal('');
    password = signal('');
    isLoading = signal(false);
    error = signal('');
    success = signal('');
    token = signal(localStorage.getItem('jwt') ?? '');
    
    readonly isLoggedIn = computed(() => !!this.token());

    constructor(private authService: AuthService) {}

    async onSubmit(event: Event) {
        event.preventDefault();
        await this.login(this.username(), this.password());
    }

    async login(username: string, password: string) {
        if (!username.trim() || !password.trim()) {
            this.error.set('Usuario y contraseña son requeridos.');
            this.success.set('');
            return;
        }

        this.isLoading.set(true);
        this.error.set('');
        this.success.set('');

        try {
            const data = await this.authService.login(username, password);
            const jwt = data.token ?? data.accessToken ?? data.jwt ?? '';

            if (!jwt) {
                throw new Error('No se recibió un JWT válido.');
            }

            localStorage.setItem('jwt', jwt);
            this.token.set(jwt);
            this.success.set('Autenticación exitosa. Token almacenado en localStorage.');
            this.username.set('');
            this.password.set('');
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Error de autenticación.';
            this.error.set(message);
        } finally {
            this.isLoading.set(false);
        }
    }

    logout() {
        localStorage.removeItem('jwt');
        this.token.set('');
        this.success.set('Sesión cerrada.');
    }
}
