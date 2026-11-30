import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { UsersComponent } from './pages/users/users.component';
import { TasksComponent } from './pages/tasks/tasks.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { XpComponent } from './pages/xp/xp.component';
import { ProjectsComponent } from './pages/projects/projects.component';
import { MemberDashboardComponent } from './pages/member-dashboard/member-dashboard.component';
import { AcessoNegadoComponent } from './pages/acesso-negado/acesso-negado.component';
import { authGuard, guestGuard, profileGuard } from './auth/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  {
    path: 'admin',
    canActivate: [authGuard],
    data: { perfis: ['ADMIN'] },
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'users', component: UsersComponent },
      // Caminhos antigos das telas compartilhadas: mantidos como redirecionamento.
      { path: 'tasks', redirectTo: '/tasks' },
      { path: 'projects', redirectTo: '/projects' },
      { path: 'xp', redirectTo: '/xp' },
      { path: 'profile/:id', redirectTo: '/profile/:id' },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' }
    ]
  },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      // Dashboard do MEMBRO; o ADMIN que abrir esta rota vai para /admin/dashboard.
      { path: 'dashboard', component: MemberDashboardComponent, canActivate: [authGuard], data: { perfis: ['MEMBRO'] } },
      { path: 'tasks', component: TasksComponent },
      { path: 'projects', component: ProjectsComponent },
      { path: 'xp', component: XpComponent },
      { path: 'perfil', canActivate: [profileGuard], children: [] },
      { path: 'profile/:id', component: ProfileComponent, canActivate: [profileGuard] },
      { path: 'acesso-negado', component: AcessoNegadoComponent }
    ]
  },
  { path: '**', redirectTo: 'login' }
];
