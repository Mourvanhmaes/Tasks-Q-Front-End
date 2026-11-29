
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const API_URL = 'http://localhost:8080/api/';
const LOGIN_URL = API_URL + 'auth/login';

export const httpInterceptor: HttpInterceptorFn = (request, next) => {
  const router = inject(Router);
  const authService = inject(AuthService);

  const isApi = request.url.startsWith(API_URL);
  const isLogin = request.url === LOGIN_URL;
  const token = authService.getToken();

  if (token && isApi && !isLogin) {
    request = request.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    });
  }

  return next(request).pipe(
    catchError((err: HttpErrorResponse) => {

      if (isApi && !isLogin) {
        if (err.status === 401) {
          console.log('Requisição não autenticada');
          authService.logout();
          router.navigate(['/login']);
        } else if (err.status === 403) {
          console.log('Usuário sem permissão');
        }
      }

      return throwError(() => err);
    })
  );
};
