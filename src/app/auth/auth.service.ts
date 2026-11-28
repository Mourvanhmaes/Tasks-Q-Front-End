import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { Observable, tap } from 'rxjs';

const API_URL = 'http://localhost:8080/api/auth';
const TOKEN_KEY = 'tasks-q-auth-token';
const USER_KEY = 'tasks-q-user';
const PROFILE_KEY = 'tasks-q-profile';

export interface UsuarioLogado {
  id: number;
  nome: string;
  email: string;
  cargo: string;
  perfil: 'ADMIN' | 'MEMBRO';
}

export interface LoginResponse {
  token: string;
  usuario: UsuarioLogado;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);

  login(email: string, senha: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_URL}/login`, {
      email: email.trim(),
      senha
    }).pipe(
      tap(resposta => {
        const storage = this.getStorage();
        if (!storage) return;

        storage.setItem(TOKEN_KEY, resposta.token);
        storage.setItem(USER_KEY, resposta.usuario.nome);
        storage.setItem(PROFILE_KEY, resposta.usuario.perfil);
      })
    );
  }

  getToken(): string | null {
    return this.getStorage()?.getItem(TOKEN_KEY) ?? null;
  }

  getUser(): string | null {
    return this.getStorage()?.getItem(USER_KEY) ?? null;
  }

  obterPerfil(): string | null {
    return this.getStorage()?.getItem(PROFILE_KEY) ?? null;
  }

  estaLogado(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    const storage = this.getStorage();
    if (!storage) return;

    storage.removeItem(TOKEN_KEY);
    storage.removeItem(USER_KEY);
    storage.removeItem(PROFILE_KEY);
  }

  private getStorage(): Storage | null {
    return isPlatformBrowser(this.platformId) ? localStorage : null;
  }
}