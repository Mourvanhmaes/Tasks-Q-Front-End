import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../components/layout/app-shell.component';
import { AuthService } from '../../auth/auth.service';


@Component({
  selector: 'app-acesso-negado',
  imports: [AppShellComponent, RouterLink],
  template: `
<app-shell>
  <div class="page acesso-negado">
    <i class="fa-solid fa-lock acesso-negado__icon" aria-hidden="true"></i>
    <h1 class="acesso-negado__title">Acesso negado</h1>
    <p class="acesso-negado__text">
      Seu perfil não tem permissão para acessar este conteúdo.
    </p>
    <a class="btn btn-primary" [routerLink]="rotaInicial">Voltar para o início</a>
  </div>
</app-shell>`,
  styles: [`
.acesso-negado { display: flex; flex-direction: column; align-items: center; justify-content: center;
  text-align: center; gap: 12px; min-height: 60vh; }
.acesso-negado__icon { font-size: 48px; opacity: .6; }
.acesso-negado__title { font-size: 28px; margin: 0; }
.acesso-negado__text { margin: 0 0 8px; opacity: .8; }
`]
})
export class AcessoNegadoComponent {
  private readonly authService = inject(AuthService);

  get rotaInicial(): string {
    return this.authService.rotaInicial();
  }
}
