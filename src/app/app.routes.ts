import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { UsersComponent } from './pages/users/users.component';
import { TasksComponent } from './pages/tasks/tasks.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { XpComponent } from './pages/xp/xp.component';
import { ProjectsComponent } from './pages/projects/projects.component';
import { authGuard } from './auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    component: LoginComponent
  },
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: 'admin',
    children: [
      {
        path: 'dashboard',
        component: DashboardComponent
      },
      {
        path: 'users',
        canActivate: [authGuard],
        data: { perfil: 'ADMIN' },
        component: UsersComponent
      },
      {
        path: 'tasks',
        component: TasksComponent
      },
      {
        path: 'projects',
        component: ProjectsComponent
      },
      {
        path: 'profile/:id',
        component: ProfileComponent
      },
      {
        path: 'xp',
        component: XpComponent
      }
    ]
  }
];