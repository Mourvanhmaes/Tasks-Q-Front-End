
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const API_BASE_URL = 'http://localhost:8080/api/';
const LOGIN_URL = API_BASE_URL + 'auth/login';

export const httpInterceptor: HttpInterceptorFn = (request, next) => {

  let router = inject(Router);
  let authService = inject(AuthService);

  let isTaskQApi = request.url.startsWith(API_BASE_URL);
  let isLoginRequest = request.url === LOGIN_URL;
  let token = authService.getToken();

  if (token && isTaskQApi && !isLoginRequest) {
    request = request.clone({
      setHeaders: { Authorization: 'Bearer ' + token }
    });
  }

  return next(request).pipe(
    catchError((err: any) => {

      if (err instanceof HttpErrorResponse && isTaskQApi && !isLoginRequest) {

        if (err.status === 401) {
          console.log("Requisição não autenticada");
          authService.logout();
          router.navigate(['/login']);
        }
        if (err.status === 403) {
          console.log("Usuario sem permisao");
          router.navigate(['/login']);
        }

      }

      return throwError(() => err);
    })
  );
};
