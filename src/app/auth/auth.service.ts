
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly TOKEN_TESTE = 'TASKQ_TOKEN_TESTE_123';

  salvarSessao(usuario: string, perfil: string): void {
    localStorage.setItem('token', this.TOKEN_TESTE);
    localStorage.setItem('usuario', usuario);
    localStorage.setItem('perfil', perfil);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getUser(): string | null {
    return localStorage.getItem('usuario');
  }

  obterPerfil(): string | null {
    return localStorage.getItem('perfil');
  }

  estaLogado(): boolean {
    return !!this.getToken();
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    localStorage.removeItem('perfil');
  }
}
