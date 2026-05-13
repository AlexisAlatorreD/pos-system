import { Routes } from '@angular/router';
import { authGuard } from '../core/guards/auth.guard';
import { roleGuard } from '../core/guards/role.guard';

export const REPORTS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard('ADMIN', 'MODERATOR')],
    loadComponent: () =>
      import('./pages/reports/reports.component')
        .then(m => m.ReportsComponent),
  },
];