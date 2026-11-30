import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, of, shareReplay, tap } from 'rxjs';

export const API_BASE_URL = 'http://localhost:8080/api/';
const AUTH_URL = `${API_BASE_URL}auth`;

const TOKEN_KEY = 'tasks-q-auth-token';
const USER_KEY = 'tasks-q-user';
const LEGACY_PROFILE_KEY = 'tasks-q-profile';

export type Perfil = 'ADMIN' | 'MEMBRO';

export interface UsuarioLogado {
  id: number;
  nome: string;
  email: string;
  cargo: string;
  perfil: Perfil;
}

export interface LoginResponse {
  token: string;
  usuario: UsuarioLogado;
}


@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _usuario = signal<UsuarioLogado | null>(this.lerUsuarioSalvo());
  /** Indica se o usuario em memoria ja foi confirmado pela API nesta carga da aplicacao. */
  private validado = false;
  private restauracao$: Observable<UsuarioLogado | null> | null = null;

  readonly usuario = this._usuario.asReadonly();
  readonly ehAdmin = computed(() => this._usuario()?.perfil === 'ADMIN');

  private get storage(): Storage | null {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
      return null;
    }
  }

  login(email: string, senha: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${AUTH_URL}/login`, {
      email: email.trim(),
      senha
    }).pipe(
      tap(resposta => {
        this.storage?.setItem(TOKEN_KEY, resposta.token);
        this.definirUsuario(resposta.usuario);
        this.validado = true;
      })
    );
  }


  me(): Observable<UsuarioLogado> {
    return this.http.get<UsuarioLogado>(`${AUTH_URL}/me`).pipe(
      tap(usuario => {
        this.definirUsuario(usuario);
        this.validado = true;
      })
    );
  }


  atualizarDadosCadastrais(dados: Pick<UsuarioLogado, 'nome' | 'email' | 'cargo'>): void {
    const atual = this._usuario();
    if (!atual) {
      return;
    }
    this.definirUsuario({ ...atual, nome: dados.nome, email: dados.email, cargo: dados.cargo });
  }


  restaurarSessao(): Observable<UsuarioLogado | null> {
    if (!this.getToken()) {
      this.limparSessao();
      return of(null);
    }
    if (this.validado) {
      return of(this._usuario());
    }
    if (!this.restauracao$) {
      this.restauracao$ = this.me().pipe(
        map((usuario): UsuarioLogado | null => usuario),
        catchError((erro: unknown) => {
          if (erro instanceof HttpErrorResponse && erro.status === 401) {
            this.limparSessao();
            return of(null);
          }
          return of(this._usuario());
        }),
        finalize(() => { this.restauracao$ = null; }),
        shareReplay(1)
      );
    }
    return this.restauracao$;
  }

  getToken(): string | null {
    return this.storage?.getItem(TOKEN_KEY) ?? null;
  }

  getUser(): string | null {
    return this._usuario()?.nome ?? null;
  }

  obterPerfil(): Perfil | null {
    return this._usuario()?.perfil ?? null;
  }

  obterId(): number | null {
    return this._usuario()?.id ?? null;
  }

  estaLogado(): boolean {
    return !!this.getToken();
  }


  /** Pagina inicial pelo perfil da sessao (nunca pelo cargo): cada perfil tem o seu dashboard. */
  rotaInicial(perfil: Perfil | null = this.obterPerfil()): string {
    return perfil === 'ADMIN' ? '/admin/dashboard' : '/dashboard';
  }

  logout(): void {
    this.limparSessao();
  }

  private limparSessao(): void {
    this.storage?.removeItem(TOKEN_KEY);
    this.storage?.removeItem(USER_KEY);
    this.storage?.removeItem(LEGACY_PROFILE_KEY);
    this._usuario.set(null);
    this.validado = false;
  }

  private definirUsuario(usuario: UsuarioLogado): void {
    const dados: UsuarioLogado = {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      cargo: usuario.cargo,
      perfil: usuario.perfil
    };
    this.storage?.setItem(USER_KEY, JSON.stringify(dados));
    this._usuario.set(dados);
  }

  private lerUsuarioSalvo(): UsuarioLogado | null {
    const bruto = this.storage?.getItem(USER_KEY);
    if (!bruto || !this.storage?.getItem(TOKEN_KEY)) {
      return null;
    }
    try {
      const dados = JSON.parse(bruto) as Partial<UsuarioLogado>;
      if (typeof dados.id === 'number' && (dados.perfil === 'ADMIN' || dados.perfil === 'MEMBRO')) {
        return dados as UsuarioLogado;
      }
    } catch {

    }
    return null;
  }
}
