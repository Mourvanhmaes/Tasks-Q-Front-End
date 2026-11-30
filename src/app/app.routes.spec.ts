import { Route } from '@angular/router';
import { routes } from './app.routes';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { MemberDashboardComponent } from './pages/member-dashboard/member-dashboard.component';
import { UsersComponent } from './pages/users/users.component';

function filho(pai: Route | undefined, path: string): Route | undefined {
  return pai?.children?.find(route => route.path === path);
}

describe('rotas por perfil', () => {
  const admin = routes.find(route => route.path === 'admin');
  const comum = routes.find(route => route.path === '' && route.children);

  it('dashboard administrativo e gestao de usuarios/cargos ficam sob /admin, somente ADMIN', () => {
    expect(admin?.data?.['perfis']).toEqual(['ADMIN']);
    expect(filho(admin, 'dashboard')?.component).toBe(DashboardComponent);
    expect(filho(admin, 'users')?.component).toBe(UsersComponent);
  });

  it('/dashboard e o dashboard do MEMBRO', () => {
    const dashboard = filho(comum, 'dashboard');
    expect(dashboard?.component).toBe(MemberDashboardComponent);
    expect(dashboard?.data?.['perfis']).toEqual(['MEMBRO']);
  });
});
