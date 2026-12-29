import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from '@core/layouts/navbar/navbar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [NavbarComponent, RouterOutlet],
  template: `<app-navbar></app-navbar> <router-outlet></router-outlet>`,
})
export class AppComponent {
  protected readonly title = signal('status-viewer-app');
}
