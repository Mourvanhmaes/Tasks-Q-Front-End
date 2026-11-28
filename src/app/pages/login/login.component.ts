import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MdbFormsModule } from 'mdb-angular-ui-kit/forms';
import { MdbRippleModule } from 'mdb-angular-ui-kit/ripple';
import { AuthService } from '../../auth/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-login',
  imports: [FormsModule, MdbFormsModule, MdbRippleModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  userLogin = '';
  senha = '';
  erro = '';
  carregando = false;

  constructor(private readonly router: Router, private readonly authService: AuthService) {}

  entrar(): void {
      if (this.carregando) return;

      const email = this.userLogin.trim();
      if (!email || !this.senha.trim()) {
        this.erro = 'Informe o e-mail e a senha para entrar.';
        return;
      }

      this.erro = '';
      this.carregando = true;

      this.authService.login(email, this.senha).subscribe({
        next: resposta => {
          const rota = resposta.usuario.perfil === 'ADMIN'
            ? '/admin/dashboard'
            : '/admin/tasks';
          void this.router.navigate([rota]);
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 401) {
            this.erro = 'E-mail ou senha inválidos, ou conta inativa.';
          } else if (error.status === 400) {
            this.erro = 'Confira o formato do e-mail e os dados informados.';
          } else if (error.status === 0 || error.status >= 500) {
            this.erro = 'Não foi possível conectar à API. Verifique se ela está ativa.';
          } else {
            this.erro = 'Não foi possível entrar. Tente novamente.';
          }
          this.carregando = false;
        },
        complete: () => {
          this.carregando = false;
        }
      });
  }

}
