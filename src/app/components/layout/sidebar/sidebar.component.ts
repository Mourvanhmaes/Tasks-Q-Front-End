import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly usuario = this.authService.usuario;
  readonly ehAdmin = this.authService.ehAdmin;

  readonly iniciais = computed(() =>
    (this.usuario()?.nome ?? 'TQ')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(parte => parte.charAt(0))
      .join('')
      .toUpperCase()
  );

  readonly perfilLabel = computed(() =>
    this.usuario()?.perfil === 'ADMIN' ? 'Administrador' : 'Membro'
  );

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
