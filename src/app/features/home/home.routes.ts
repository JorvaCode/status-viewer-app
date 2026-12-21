import { Routes } from '@angular/router';
import { authGuard } from '@features/auth/guards/auth.guard';
import { HomeComponent } from './components/home/home.component';

export const HOME_ROUTES: Routes = [
  {
    path: '',
    component: HomeComponent,
    title: 'Panel principal',
    canActivate: [authGuard],
  },
];
