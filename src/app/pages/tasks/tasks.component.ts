import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MdbFormsModule } from 'mdb-angular-ui-kit/forms';
import { MdbRippleModule } from 'mdb-angular-ui-kit/ripple';
import { MdbModalService } from 'mdb-angular-ui-kit/modal';
import { AppShellComponent } from '../../components/layout/app-shell.component';
import { PageHeaderComponent } from '../../components/layout/page-header.component';
import { BoardColumnComponent } from '../../components/tasks/board-column.component';
import { TaskCardComponent } from '../../components/tasks/task-card/task-card.component';
import { TaskFormModalComponent } from '../../components/modals/task-form-modal/task-form-modal.component';
import { TaskDetailModalComponent } from '../../components/modals/task-detail-modal/task-detail-modal.component';
import { MoveOption, Task, TaskStatus } from '../../models/task';
import { TaskApi, TaskProject, TaskUser } from '../../models/task-api';
import { TaskRequest } from '../../models/task/task-request';
import { TasksService } from '../../services/tasks.service';
import { AuthService } from '../../auth/auth.service';
import { mensagemErro } from '../../auth/http-interceptor-service';
import { VinculosTarefa, podeAlterarTarefa, podeConcluirTarefa, podeIniciarTarefa } from '../../auth/permissoes';
import { TaskApiService } from '../../services/task-api.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-tasks',
  imports: [
    FormsModule,
    AppShellComponent,
    PageHeaderComponent,
    BoardColumnComponent,
    TaskCardComponent,
    MdbFormsModule,
    MdbRippleModule
  ],
  templateUrl: './tasks.component.html',
  styleUrl: './tasks.component.scss'
})
export class TasksComponent implements OnInit {

  private modal = inject(MdbModalService);
  private tasksService = inject(TasksService);
  private auth = inject(AuthService);
  private api = inject(TaskApiService);

  projects: TaskProject[] = [];
  users: TaskUser[] = [];
  busca = '';
  projetoSelecionado = '';
  statusSelecionado = '';
  prioridadeSelecionada = '';

  private todasTarefas: Task[] = [];

  columns = this.tasksService.columns;
  currentUser = this.auth.usuario;

  ngOnInit() {
    this.loadTasks();
  }

  openTaskModal() {
    const modal = this.modal.open(TaskFormModalComponent, {
      modalClass: 'modal-dialog-centered modal-lg'
    });

    modal.onClose.subscribe(result => {
      if (result) this.loadTasks();
    });
  }

  openTaskDetailModal(task: Task) {
    const modal = this.modal.open(TaskDetailModalComponent, {
      modalClass: 'modal-dialog-centered modal-lg',
      data: {
        taskId: task.id,
        podeConcluir: this.canConclude(task),
        podeAlterar: this.canEdit(task)
      }
    });

    modal.onClose.subscribe(result => {
      if (result) this.loadTasks();
    });
  }

  initials(task: Task) {
    return this.users
      .find(user => user.id === Number(task.assigneeId))
      ?.nome?.slice(0, 2).toUpperCase() ?? '--';
  }

  projectName(task: Task) {
    return this.projects.find(
      project => project.id === Number(task.projectId)
    )?.name ?? '';
  }

  concludedBy(task: Task) {
    return this.users.find(
      user => user.id === Number(task.concludedById)
    )?.nome ?? '';
  }


  moveOptions(task: Task): MoveOption[] {
    if (task.concluded) return [];

    let options: MoveOption[];
    if (task.status === 'todo')
      options = [{ status: 'doing', label: 'Iniciar', icon: 'fa-play' }];
    else if (task.status === 'doing')
      options = [
        { status: 'todo', label: 'Voltar', icon: 'fa-arrow-left' },
        { status: 'done', label: 'Concluido', icon: 'fa-arrow-right' }
      ];
    else if (task.status === 'done')
      options = [{ status: 'doing', label: 'Reabrir', icon: 'fa-arrow-left' }];
    else
      options = [{ status: 'doing', label: 'Retomar', icon: 'fa-play' }];

    return options.filter(option => this.canMoveTo(task, option.status));
  }

  /** Mesma regra da API: ADMIN ou dono do projeto da tarefa. A API valida novamente. */
  canConclude(task: Task) {
    return podeConcluirTarefa(this.currentUser(), this.vinculos(task));
  }

  /** Editar/excluir (PUT /task/update e DELETE): ADMIN, criador ou dono do projeto. */
  canEdit(task: Task) {
    return podeAlterarTarefa(this.currentUser(), this.vinculos(task));
  }

  private canMoveTo(task: Task, status: TaskStatus) {
    const usuario = this.currentUser();
    const vinculos = this.vinculos(task);
    if (status === 'doing') return podeIniciarTarefa(usuario, vinculos);
    if (status === 'done') return podeConcluirTarefa(usuario, vinculos);
    return podeAlterarTarefa(usuario, vinculos);
  }

  private vinculos(task: Task): VinculosTarefa {
    const projeto = this.projects.find(project => project.id === Number(task.projectId));
    return {
      creatorId: task.creatorId ? Number(task.creatorId) : null,
      assigneeId: task.assigneeId ? Number(task.assigneeId) : null,
      projectOwnerId: projeto?.ownerId ?? null,
      temProjeto: !!task.projectId
    };
  }

  assigneeName(task: Task) {
    return this.users.find(user => user.id === Number(task.assigneeId))?.nome ?? '';
  }

  move(task: Task, status: TaskStatus) {
    if (status === 'doing') {
      // start tambem e permitido ao responsavel pela tarefa; update nao.
      this.api.start(Number(task.id)).subscribe({
        next: () => this.loadTasks(),
        error: erro => Swal.fire('Erro', mensagemErro(erro, 'Não foi possível atualizar a tarefa.'), 'error')
      });
      return;
    }

    const request: TaskRequest = {
      id: Number(task.id),
      title: task.title,
      description: task.description,
      status: (status === 'todo' ? 'PENDENTE' : 'CONCLUIDO') as TaskRequest['status'],
      priority: task.priority.toUpperCase() as 'BAIXA' | 'MEDIA' | 'ALTA',
      assigneeId: Number(task.assigneeId),
      deadLine: task.dueLabel,
      projectId: Number(task.projectId)
    };

    this.api.update(request).subscribe({
      next: () => this.loadTasks(),
      error: erro => Swal.fire('Erro', mensagemErro(erro, 'Não foi possível atualizar a tarefa.'), 'error')
    });
  }

  conclude(task: Task) {
    this.api.completed(Number(task.id)).subscribe({
      next: () => this.loadTasks(),
      error: erro => Swal.fire('Erro', mensagemErro(erro, 'Não foi possível concluir a tarefa.'), 'error')
    });
  }

  reopen(task: Task) {
    this.move(task, 'doing');
  }

  aplicarFiltros() {
    const termo = this.busca.trim().toLocaleLowerCase('pt-BR');

    const filtradas = this.todasTarefas.filter(task => {
      const usuario = this.users.find(
        user => user.id === Number(task.assigneeId)
      );
      const projeto = this.projects.find(
        project => project.id === Number(task.projectId)
      );

      const correspondeBusca =
        !termo ||
        task.title.toLocaleLowerCase('pt-BR').includes(termo) ||
        task.description.toLocaleLowerCase('pt-BR').includes(termo) ||
        (usuario?.nome ?? '').toLocaleLowerCase('pt-BR').includes(termo) ||
        (projeto?.name ?? '').toLocaleLowerCase('pt-BR').includes(termo);

      const correspondeProjeto =
        !this.projetoSelecionado ||
        task.projectId === this.projetoSelecionado;

      const correspondeStatus =
        !this.statusSelecionado ||
        task.status === this.statusSelecionado;

      const correspondePrioridade =
        !this.prioridadeSelecionada ||
        task.priority === this.prioridadeSelecionada;

      return correspondeBusca &&
        correspondeProjeto &&
        correspondeStatus &&
        correspondePrioridade;
    });

    this.tasksService.replaceTasks(filtradas);
  }

  get temFiltrosAtivos(): boolean {
    return Boolean(
      this.busca ||
      this.projetoSelecionado ||
      this.statusSelecionado ||
      this.prioridadeSelecionada
    );
  }

  limparFiltros() {
    this.busca = '';
    this.projetoSelecionado = '';
    this.statusSelecionado = '';
    this.prioridadeSelecionada = '';
    this.aplicarFiltros();
  }

  private loadTasks() {
    forkJoin({
      projects: this.api.listProjects(),
      users: this.api.listUsers()
    }).subscribe({
      next: ({ projects, users }) => {
        this.projects = projects;
        this.users = users;

        if (!projects.length) {
          this.todasTarefas = [];
          this.tasksService.replaceTasks([]);
          return;
        }

        forkJoin(
          projects.map(project => this.api.listByProject(project.id))
        ).subscribe({
          next: lists => {
            this.todasTarefas = lists.flatMap((tasks, i) =>
              tasks.map(task => this.toTask(task, projects[i].id))
            );
            this.aplicarFiltros();
          },
          error: () => Swal.fire('Erro', 'Não foi possível carregar as tarefas.', 'error')
        });
      },
      error: () => Swal.fire('Erro', 'Não foi possível carregar os dados.', 'error')
    });
  }

  private toTask(task: TaskApi, projectId: number): Task {
    return {
      id: String(task.id),
      title: task.title,
      description: task.description,
      priority: task.priority.toLowerCase() as Task['priority'],
      status: ({
        PENDENTE: 'todo',
        ANDAMENTO: 'doing',
        CONCLUIDO: 'done',
        ATRASADA: 'todo'
      }[task.status]) as TaskStatus,
      projectId: String(projectId),
      assigneeId: String(task.assigneeId),
      creatorId: task.creatorId != null ? String(task.creatorId) : undefined,
      dueLabel: task.deadLine,
      overdue: task.status === 'ATRASADA',
      xp: this.xpForPriority(task.priority),
      concluded: task.status === 'CONCLUIDO'
    };
  }

  private xpForPriority(priority: TaskApi['priority']): number {
    return { BAIXA: 10, MEDIA: 20, ALTA: 30 }[priority];
  }
}
