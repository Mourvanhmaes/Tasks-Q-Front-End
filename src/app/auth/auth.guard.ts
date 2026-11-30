
import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router, UrlTree } from '@angular/router';
import { Observable, map } from 'rxjs';
import { AuthService, Perfil } from './auth.service';


export const authGuard: CanActivateFn = (route): Observable<boolean | UrlTree> => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.restaurarSessao().pipe(
    map(usuario => {
      if (!usuario) {
        return router.createUrlTree(['/login']);
      }

      const perfis = route.data['perfis'] as Perfil[] | undefined;
      if (perfis?.length && !perfis.includes(usuario.perfil)) {
        return router.createUrlTree([authService.rotaInicial(usuario.perfil)]);
      }

      return true;
    })
  );
};

/** Telas publicas (login): quem ja tem sessao valida vai direto para a sua pagina inicial. */
export const guestGuard: CanActivateFn = (): Observable<boolean | UrlTree> => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.restaurarSessao().pipe(
    map(usuario => usuario ? router.createUrlTree([authService.rotaInicial(usuario.perfil)]) : true)
  );
};


export const profileGuard: CanActivateFn = (route: ActivatedRouteSnapshot): boolean | UrlTree => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const usuario = authService.usuario();

  if (!usuario) {
    return router.createUrlTree(['/login']);
  }

  const id = Number(route.paramMap.get('id'));
  if (!route.paramMap.has('id') || !Number.isInteger(id) || id <= 0) {
    return router.createUrlTree(['/profile', usuario.id]);
  }

  if (usuario.perfil !== 'ADMIN' && id !== usuario.id) {
    return router.createUrlTree(['/profile', usuario.id]);
  }

  return true;
};
