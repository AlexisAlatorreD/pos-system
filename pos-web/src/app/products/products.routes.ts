import { Routes } from '@angular/router';
import { authGuard } from '../core/guards/auth.guard';
import { roleGuard } from '../core/guards/role.guard';

export const PRODUCTS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard('ADMIN', 'MODERATOR')],
    loadComponent: () =>
      import('./pages/products-list/products-list.component')
        .then(m => m.ProductsListComponent),
  },
];