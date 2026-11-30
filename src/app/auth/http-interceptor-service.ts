import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_BASE_URL, AuthService } from './auth.service';

const LOGIN_URL = API_BASE_URL + 'auth/login';


export const httpInterceptor: HttpInterceptorFn = (request, next) => {
  const router = inject(Router);
  const authService = inject(AuthService);

  const isTaskQApi = request.url.startsWith(API_BASE_URL);
  const isLoginRequest = request.url === LOGIN_URL;
  const token = authService.getToken();

  if (token && isTaskQApi && !isLoginRequest) {
    request = request.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    });
  }

  return next(request).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && isTaskQApi && !isLoginRequest) {
        if (err.status === 401) {
          authService.logout();
          router.navigate(['/login']);
        } else if (err.status === 403 && request.method === 'GET') {
          router.navigate(['/acesso-negado'], { skipLocationChange: true });
        }
      }

      return throwError(() => err);
    })
  );
};


export function mensagemErro(erro: unknown, padrao: string): string {
  if (erro instanceof HttpErrorResponse && erro.status === 403) {
    return 'Você não tem permissão para realizar esta ação.';
  }
  return padrao;
}
