import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const API_BASE_URL = 'http://localhost:8080/api/';
const LOGIN_URL = `${API_BASE_URL}auth/login`;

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
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        isTaskQApi &&
        !isLoginRequest
      ) {
        authService.logout();
        void router.navigate(['/login']);
      }

      return throwError(() => error);
    })
  );
};