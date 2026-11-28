import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap, map } from 'rxjs';

const API_URL = 'http://localhost:8080/api/auth';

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

  private get storage(): Storage | null {
    return typeof localStorage === 'undefined' ? null : localStorage;
  }

  login(email: string, senha: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_URL}/login`, {
      email: email.trim(),
      senha
    }).pipe(
      tap(resposta => {
        this.storage?.setItem('tasks-q-auth-token', resposta.token);
        this.storage?.setItem('tasks-q-user', resposta.usuario.nome);
        this.storage?.setItem('tasks-q-profile', resposta.usuario.perfil);
      })
    );
  }

  me(): Observable<UsuarioLogado> {
    return this.http.get<UsuarioLogado>(`${API_URL}/me`).pipe(
      tap(usuario => {
        this.storage?.setItem('tasks-q-user', usuario.nome);
        this.storage?.setItem('tasks-q-profile', usuario.perfil);
      })
    );
  }

  getToken(): string | null {
    return this.storage?.getItem('tasks-q-auth-token') ?? null;
  }

  getUser(): string | null {
    return this.storage?.getItem('tasks-q-user') ?? null;
  }

  obterPerfilme(): Observable<string> {
    return this.me().pipe(map(usuario => usuario.perfil));
  }

  obterPerfil(): string | null {
    return this.storage?.getItem('tasks-q-profile') ?? null;
  }

  estaLogado(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    this.storage?.removeItem('tasks-q-auth-token');
    this.storage?.removeItem('tasks-q-user');
    this.storage?.removeItem('tasks-q-profile');
  }
}