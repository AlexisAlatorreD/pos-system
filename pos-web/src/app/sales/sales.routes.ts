import { Routes } from '@angular/router';
import { authGuard } from '../core/guards/auth.guard';
import { roleGuard } from '../core/guards/role.guard';

export const SALES_ROUTES: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard('ADMIN', 'MODERATOR')],
    loadComponent: () =>
      import('./pages/pos/pos.component').then(m => m.PosComponent),
  },
  {
    path: 'history',
    canActivate: [authGuard, roleGuard('ADMIN', 'MODERATOR')],
    loadComponent: () =>
      import('./pages/sales-history/sales-history.component')
        .then(m => m.SalesHistoryComponent),
  },
];