import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MdbFormsModule } from 'mdb-angular-ui-kit/forms';
import { MdbRippleModule } from 'mdb-angular-ui-kit/ripple';
import { AuthService } from '../../auth/auth.service';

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

  constructor(private readonly router: Router, private readonly authService: AuthService) {}

  entrar(): void {
    if (!this.userLogin.trim() || !this.senha.trim()) {
      this.erro = 'Informe o e-mail e a senha para entrar.';
      return;
    }
    if(this.userLogin.trim() === 'admin' && this.userLogin.trim() === 'admin'){
      this.erro = '';
      this.authService.salvarSessao(this.userLogin.trim(), 'admin');
      this.router.navigate(['/admin/dashboard']);

    }else if(this.userLogin.trim() === 'user' && this.userLogin.trim() === 'user'){
      this.erro = '';
      this.authService.salvarSessao(this.userLogin.trim(), 'user');
      this.router.navigate(['/admin/tasks']);

    }
    else{
      this.erro = 'Usuário não encontrado';
    }

  }

}
