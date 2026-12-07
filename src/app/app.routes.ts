import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'registro' },
  { path: 'registro', title: 'Unravel', loadComponent: () => import('./features/log/log-page').then((m) => m.LogPage) },
  { path: 'patrones', title: 'Unravel', loadComponent: () => import('./features/patterns/patterns-page').then((m) => m.PatternsPage) },
  { path: 'diario', title: 'Unravel', loadComponent: () => import('./features/journal/journal-page').then((m) => m.JournalPage) },
  { path: 'progreso', title: 'Unravel', loadComponent: () => import('./features/progress/progress-page').then((m) => m.ProgressPage) },
  { path: 'momento-dificil', title: 'Unravel', loadComponent: () => import('./features/crisis/crisis-page').then((m) => m.CrisisPage) },
  { path: 'cuenta', title: 'Unravel', loadComponent: () => import('./features/account/account-page').then((m) => m.AccountPage) },
  { path: '**', redirectTo: 'registro' },
];
