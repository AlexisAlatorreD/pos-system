import { Routes } from '@angular/router';
import { authGuard }  from '../core/guards/auth.guard';
import { roleGuard }  from '../core/guards/role.guard';

export const USERS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [authGuard, roleGuard('ADMIN')],
    loadComponent: () =>
      import('./pages/users-list/users-list.component')
        .then(m => m.UsersListComponent),
  },
];