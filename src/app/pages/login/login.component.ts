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

      this.erro = '';
      this.carregando = true;

      this.authService.login(this.userLogin.trim(), this.senha.trim()).subscribe({
        next: resposta => {
          if (resposta.usuario.cargo === 'ADMIN') {
            this.router.navigate(['/admin/dashboard']);
          } else { //entrada de usuario
            this.router.navigate(['/admin/tasks']);
          }
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 401) {
            this.erro = 'Dados invalidos, ou conta inativa.';
          } else if (error.status === 400) {
            this.erro = 'Confira os dados informados.';
          } else if (error.status === 0 || error.status >= 500) {
            this.erro = 'Erro no Servidor';
          } else {
            this.erro = 'Erro. Tente novamente.';
          }
          this.carregando = false;
        },
        complete: () => {
          this.carregando = false;
        }
      });
  }

}
