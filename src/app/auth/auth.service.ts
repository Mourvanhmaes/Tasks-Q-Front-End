
import { HttpClient } from '@angular/common/http';
import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, tap } from 'rxjs';

const API_URL = 'http://localhost:8080/api/auth';

export interface UsuarioLogado {
  id: number;
  nome: string;
  email: string;
  cargo: string;
}

export interface LoginResponse {
  token: string;
  usuario: UsuarioLogado;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);

  private get browser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  login(email: string, senha: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_URL}/login`, {
      email: email.trim(),
      senha
    }).pipe(
      tap(resposta => {
        if (this.browser) {
          localStorage.setItem('tasks-q-auth-token', resposta.token);
          localStorage.setItem('tasks-q-user', resposta.usuario.nome);
          localStorage.setItem('tasks-q-role', resposta.usuario.cargo);
        }
      })
    );
  } 

  me(): Observable<UsuarioLogado> {
    return this.http.get<UsuarioLogado>(`${API_URL}/me`).pipe(
      tap(usuario => {
        if (this.browser) {
          localStorage.setItem('tasks-q-user', usuario.nome);
          localStorage.setItem('tasks-q-role', usuario.cargo);
        }
      })
    );
  }

  getToken(): string | null {
    return this.browser ? localStorage.getItem('tasks-q-auth-token') : null;
  }

  getUser(): string | null {
    return this.browser ? localStorage.getItem('tasks-q-user') : null;
  }

  obterRole(): string | null {
    return this.browser ? localStorage.getItem('tasks-q-role') : null;
  }

  estaLogado(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    if (this.browser) {
      localStorage.removeItem('tasks-q-auth-token');
      localStorage.removeItem('tasks-q-user');
      localStorage.removeItem('tasks-q-role');
    }
  }
}
