import { Routes } from '@angular/router';
import { authGuard } from '../core/guards/auth.guard';
import { roleGuard } from '../core/guards/role.guard';

export const INVENTORY_ROUTES: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard('ADMIN', 'MODERATOR')],
    loadComponent: () =>
      import('./pages/inventory/inventory.component')
        .then(m => m.InventoryComponent),
  },
];