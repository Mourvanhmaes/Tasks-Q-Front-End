import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MdbRippleModule } from 'mdb-angular-ui-kit/ripple';
import { MdbModalService } from 'mdb-angular-ui-kit/modal';
import { AppShellComponent } from '../../components/layout/app-shell.component';
import { PageHeaderComponent } from '../../components/layout/page-header.component';
import { ProjectCardComponent } from '../../components/projects/project-card/project-card.component';
import { ProjectFormModalComponent } from '../../components/modals/project-form-modal/project-form-modal.component';
import { ProjectCardData } from '../../models/project';
import { ProjectApi } from '../../models/project-api';
import { UsuarioDiretorio } from '../../models/users';
import { ProjectApiService } from '../../services/project-api.service';
import { AuthService } from '../../auth/auth.service';
import { podeGerenciarProjeto } from '../../auth/permissoes';
import { UsersService } from '../../services/users.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-projects',
  imports: [FormsModule, AppShellComponent, PageHeaderComponent, ProjectCardComponent, MdbRippleModule],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.scss'
})
export class ProjectsComponent implements OnInit {
  projects: ProjectCardData[] = [];
  busca = '';
  statusSelecionado = '';

  private apiProjects: ProjectApi[] = [];
  private todosProjetos: ProjectCardData[] = [];

  private users: UsuarioDiretorio[] = [];

  constructor(
    private modalService: MdbModalService,
    private readonly projectApi: ProjectApiService,
    private readonly authService: AuthService,
    private readonly usersService: UsersService
  ) {}
    ngOnInit(): void { this.load();
  }


  podeGerenciar(card: ProjectCardData): boolean {
    const project = this.apiProjects.find(item => item.id === card.id);
    return podeGerenciarProjeto(this.authService.usuario(), project?.ownerId);
  }

  podeCriar(): boolean {
    return this.authService.usuario()?.perfil === 'ADMIN';
  }

  openProjectModal(card?: ProjectCardData): void {
    const project = card ? this.apiProjects.find(item => item.id === card.id) : undefined;
    const modal = this.modalService.open(ProjectFormModalComponent, {
      modalClass: 'modal-dialog-centered modal-lg'
      , data: { project }
    });
    modal.onClose.subscribe(result => { if (result) this.load(); });
  }

  private load(): void {
    this.projectApi.findall().subscribe({
      next: projects => {
        this.apiProjects = projects;
        this.todosProjetos = projects.map(project => this.toCard(project));
        this.aplicarFiltros();
      },
      error: () => Swal.fire('Erro', 'Não foi possível carregar os projetos.', 'error')
    });
    // Diretorio (id, nome) e liberado a qualquer perfil; GET /api/usuarios e exclusivo do ADMIN
    // e, para o MEMBRO, abriria a tela de acesso negado.
    this.usersService.listarDiretorio().subscribe({
      next: users => {
        this.users = users;
        this.todosProjetos = this.apiProjects.map(project => this.toCard(project));
        this.aplicarFiltros();
      },
      error: () => Swal.fire('Erro', 'Não foi possível carregar os responsáveis dos projetos.', 'error')
    });
  }

  aplicarFiltros(): void {
    const termo = this.busca.trim().toLocaleLowerCase('pt-BR');

    this.projects = this.todosProjetos.filter(project => {
      const correspondeBusca =
        !termo ||
        project.name.toLocaleLowerCase('pt-BR').includes(termo) ||
        project.description.toLocaleLowerCase('pt-BR').includes(termo);

      const correspondeStatus =
        !this.statusSelecionado ||
        project.statusLabel === this.statusSelecionado;

      return correspondeBusca && correspondeStatus;
    });
  }

  get temFiltrosAtivos(): boolean {
    return Boolean(this.busca || this.statusSelecionado);
  }

  limparFiltros(): void {
    this.busca = '';
    this.statusSelecionado = '';
    this.aplicarFiltros();
  }
  private toCard(project: ProjectApi): ProjectCardData {
    const completed = project.status === 'CONCLUIDO'; const delayed = project.status === 'ATRASADA';
    const owner = this.users.find(user => user.id === project.ownerId);
    return { id: project.id, name: project.name, description: project.description, statusLabel: completed ? 'Concluído' : delayed ? 'Atrasado' : project.status === 'ANDAMENTO' ? 'Em andamento' : 'Pendente', statusModifier: completed ? 'success' : delayed ? 'danger' : project.status === 'ANDAMENTO' ? 'info' : 'neutral', progress: completed ? '100%' : '0%', percentLabel: completed ? '100%' : '0%', progressModifier: completed ? 'success' : delayed ? 'danger' : 'neutral', avatars: [], tasksLabel: 'Tarefas disponíveis na tela de tarefas', deadlineLabel: project.deadLine, deadlineOverdue: delayed, ownerLabel: owner?.nome ?? 'Não informado' };
  }
}
