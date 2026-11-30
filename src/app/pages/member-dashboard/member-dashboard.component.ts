import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import Swal from 'sweetalert2';
import { AppShellComponent } from '../../components/layout/app-shell.component';
import { StatCardComponent } from '../../components/dashboard/stat-card/stat-card.component';
import { HolidaysCardComponent } from '../../components/dashboard/holidays-card/holidays-card.component';
import { ProjectListItemComponent } from '../../components/dashboard/project-list-item/project-list-item.component';
import { TasksSummaryComponent } from '../../components/dashboard/tasks-summary/tasks-summary.component';
import { Holiday, NextHoliday, ProjectListItemData, StatCardData, TaskSummaryItem } from '../../models/dashboard';
import { DashboardHoliday, DashboardProject, DashboardTask } from '../../models/dashboard-api';
import { UserApiResponse } from '../../models/users';
import { DashboardService } from '../../services/dashboard.service';
import { UsersService } from '../../services/users.service';
import { AuthService } from '../../auth/auth.service';

/**
 * Dashboard do MEMBRO. Usa somente endpoints que a API libera para esse perfil:
 * - GET /api/task/user/{id}      -> tarefas atribuidas ao usuario logado;
 * - GET /api/project/all e GET /api/task/project/{id} -> projetos em que ele e dono ou tem tarefa;
 * - GET /api/usuarios/{id}       -> o proprio cadastro (XP e elo);
 * - GET /api/feriados.
 *
 * Nao ha ranking: o XP dos colegas so sai em GET /api/usuarios, exclusivo do ADMIN.
 */
export type EstadoCarga = 'carregando' | 'erro' | 'pronto';

@Component({
  selector: 'app-member-dashboard',
  imports: [AppShellComponent, StatCardComponent, HolidaysCardComponent, ProjectListItemComponent, TasksSummaryComponent],
  templateUrl: './member-dashboard.component.html',
  styleUrls: ['../dashboard/dashboard.component.scss', './member-dashboard.component.scss']
})
export class MemberDashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly usersService = inject(UsersService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly usuario = this.authService.usuario;

  nextHoliday: NextHoliday = { date: '--', name: 'Nenhum feriado próximo', caption: 'Próximo feriado nacional' };
  holidays: Holiday[] = [];
  statCards: StatCardData[] = [];
  projects: ProjectListItemData[] = [];
  taskSummary: TaskSummaryItem[] = [];
  perfil: UserApiResponse | null = null;
  /** Estados separados para nao confundir erro com lista vazia. */
  estadoProjetos: EstadoCarga = 'carregando';
  estadoTarefas: EstadoCarga = 'carregando';

  private myTasks: DashboardTask[] = [];
  private myProjects: DashboardProject[] = [];
  private apiErrorShown = false;

  ngOnInit(): void {
    const id = this.authService.obterId();
    if (!id) return;

    this.loadMyTasks(id);
    this.loadMyProjects(id);
    this.loadProfile(id);
    this.loadHolidays();
  }

  goToProjects(): void { this.router.navigate(['/projects']); }
  goToTasks(): void { this.router.navigate(['/tasks']); }

  get eloLabel(): string {
    switch (this.perfil?.elo) {
      case 'JUNIOR': return 'Júnior';
      case 'PLENO': return 'Pleno';
      case 'ESPECIALISTA': return 'Especialista';
      case 'LEGACY': return 'Legacy';
      default: return 'Iniciante';
    }
  }

  private loadMyTasks(userId: number): void {
    this.dashboardService.listTasksByUser(userId).subscribe({
      next: tasks => {
        this.myTasks = tasks;
        this.estadoTarefas = 'pronto';
        this.updateCards();
      },
      error: () => {
        this.estadoTarefas = 'erro';
        this.updateCards();
        this.showApiError();
      }
    });
  }

  /** Projetos em que o usuario e dono ou tem ao menos uma tarefa atribuida. */
  private loadMyProjects(userId: number): void {
    this.dashboardService.listProjects().subscribe({
      next: projects => {
        const tasksPorProjeto = projects.length
          ? forkJoin(projects.map(project => this.dashboardService.listTasksByProject(project.id)))
          : of([] as DashboardTask[][]);

        tasksPorProjeto.subscribe({
          next: lists => {
            const meus = projects
              .map((project, i) => ({ project, tasks: lists[i] }))
              .filter(({ project, tasks }) =>
                project.ownerId === userId || tasks.some(task => task.assigneeId === userId));

            this.myProjects = meus.map(({ project }) => project);
            this.projects = meus.map(({ project, tasks }) => this.toProjectCard(project, tasks, userId));
            this.estadoProjetos = 'pronto';
            this.updateCards();
          },
          error: () => this.falhaProjetos()
        });
      },
      error: () => this.falhaProjetos()
    });
  }

  private falhaProjetos(): void {
    this.estadoProjetos = 'erro';
    this.myProjects = [];
    this.projects = [];
    this.updateCards();
    this.showApiError();
  }

  private loadProfile(userId: number): void {
    this.usersService.buscarPorId(userId).subscribe({
      next: perfil => this.perfil = perfil,
      error: () => this.showApiError()
    });
  }

  private loadHolidays(): void {
    this.dashboardService.listHolidays().subscribe({
      next: holidays => this.updateHolidays(holidays),
      error: () => this.showApiError()
    });
  }

  private updateCards(): void {
    const total = this.myTasks.length;
    const completed = this.myTasks.filter(task => task.status === 'CONCLUIDO').length;
    const inProgress = this.myTasks.filter(task => task.status === 'ANDAMENTO').length;
    const overdue = this.myTasks.filter(task => task.status === 'ATRASADA').length;
    const pending = total - completed;

    const activeProjects = this.myProjects.filter(project => project.status !== 'CONCLUIDO').length;

    const tarefasCard: StatCardData = {
      icon: 'fa-solid fa-clipboard-list', iconModifier: 'purple', title: 'Minhas Tarefas Pendentes',
      value: String(pending), trendLabel: overdue ? `${overdue} atrasada(s)` : 'Tudo em dia',
      trendModifier: overdue ? 'danger' : 'success', caption: 'Tarefas atribuídas a você',
      progress: this.percent(pending, total), progressModifier: 'purple', total: `de ${total} no total`
    };
    const projetosCard: StatCardData = {
      icon: 'fa-solid fa-layer-group', iconModifier: 'blue', title: 'Meus Projetos Ativos',
      value: String(activeProjects), trendLabel: '', trendModifier: 'success',
      caption: 'Projetos que você lidera ou em que tem tarefas',
      progress: this.percent(activeProjects, this.myProjects.length), progressModifier: 'blue',
      total: `de ${this.myProjects.length} no total`
    };

    this.statCards = [
      this.aplicarEstado(tarefasCard, this.estadoTarefas, 'Não foi possível carregar suas tarefas'),
      this.aplicarEstado(projetosCard, this.estadoProjetos, 'Não foi possível carregar seus projetos')
    ];

    if (this.estadoTarefas !== 'pronto') {
      this.taskSummary = [];
      return;
    }

    this.taskSummary = [
      this.toSummary('Concluídas', completed, total, 'success'),
      this.toSummary('Em andamento', inProgress, total, 'blue'),
      this.toSummary('Atrasadas', overdue, total, 'danger')
    ];
  }

  private toProjectCard(project: DashboardProject, projectTasks: DashboardTask[], userId: number): ProjectListItemData {
    const completed = projectTasks.filter(task => task.status === 'CONCLUIDO').length;
    const mine = projectTasks.filter(task => task.assigneeId === userId).length;
    const status = this.projectStatus(project.status);
    const progress = this.percent(completed, projectTasks.length);
    const owner = project.ownerId === userId;

    return {
      icon: 'fa-solid fa-layer-group', iconModifier: owner ? 'purple' : 'blue', title: project.name,
      statusLabel: status.label, statusModifier: status.modifier, description: project.description,
      tasksLabel: `${completed} de ${projectTasks.length} tarefas`,
      membersLabel: owner ? 'Você é o responsável' : `${mine} tarefa(s) sua(s)`,
      deadlineLabel: `Entrega em ${this.formatDate(project.deadLine)}`,
      deadlineModifier: project.status === 'ATRASADA' ? 'alert' : project.status === 'CONCLUIDO' ? 'done' : null,
      progress, progressModifier: status.progressModifier, percentLabel: progress,
      avatars: [], moreAvatars: null
    };
  }

  private updateHolidays(holidays: DashboardHoliday[]): void {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const next = holidays
      .filter(holiday => new Date(`${holiday.data}T00:00:00`) >= today)
      .sort((first, second) => first.data.localeCompare(second.data));
    const [first, ...others] = next;
    if (!first) return;

    this.nextHoliday = { date: this.formatDate(first.data), name: first.title, caption: 'Próximo feriado nacional' };
    this.holidays = others.slice(0, 3).map((holiday, index) => ({
      date: this.formatDate(holiday.data), name: holiday.title,
      dotModifier: index === 0 ? 'purple' : index === 1 ? 'blue' : 'success'
    }));
  }

  /** Enquanto carrega ou apos erro, o card nao exibe numeros (evita mostrar 0 como se fosse real). */
  private aplicarEstado(card: StatCardData, estado: EstadoCarga, mensagemErro: string): StatCardData {
    if (estado === 'pronto') return card;
    const erro = estado === 'erro';
    return {
      ...card,
      value: '--',
      trendLabel: erro ? 'Erro ao carregar' : 'Carregando...',
      trendModifier: erro ? 'danger' : 'success',
      caption: erro ? mensagemErro : card.caption,
      progress: '0%',
      total: ''
    };
  }

  private toSummary(label: string, count: number, total: number, modifier: 'success' | 'blue' | 'danger'): TaskSummaryItem {
    const progress = this.percent(count, total);
    return { label, count: String(count), percentLabel: progress, progress, modifier };
  }

  private projectStatus(status: DashboardProject['status']): { label: string; modifier: 'info' | 'danger' | 'success'; progressModifier: 'purple' | 'blue' | 'success' | 'danger' } {
    if (status === 'CONCLUIDO') return { label: 'Concluído', modifier: 'success', progressModifier: 'success' };
    if (status === 'ATRASADA') return { label: 'Atrasado', modifier: 'danger', progressModifier: 'danger' };
    return { label: status === 'PENDENTE' ? 'Pendente' : 'Em andamento', modifier: 'info', progressModifier: 'blue' };
  }

  private percent(value: number, total: number): string {
    return total ? `${Math.round((value / total) * 100)}%` : '0%';
  }

  private formatDate(date: string): string {
    return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(new Date(`${date}T00:00:00`));
  }

  private showApiError(): void {
    if (this.apiErrorShown) return;
    this.apiErrorShown = true;
    Swal.fire('Não foi possível carregar a dashboard', 'Verifique se a API está em execução.', 'error');
  }
}
