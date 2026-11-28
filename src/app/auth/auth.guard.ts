import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.estaLogado()) {
    return router.createUrlTree(['/login']);
  }

  if (route.data['perfil'] === 'ADMIN' && authService.obterPerfil() !== 'ADMIN') {
    return router.createUrlTree(['/admin/tasks']);
  }

  return true;
};