import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {

  constructor( private readonly authService: AuthService) {}

    get usuarioLogin(): string {
      return this.authService.getUser() ?? 'Erro ao carregar';
    }
    get cargoLogin(): string{
      return this.authService.obterPerfil() ?? 'Erro ao carregar';
    }

  logout(): void{
    this.authService.logout();  

  }
}
