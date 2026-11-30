import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MdbModalRef, MdbModalService } from 'mdb-angular-ui-kit/modal';
import { MdbFormsModule } from 'mdb-angular-ui-kit/forms';
import { MdbRippleModule } from 'mdb-angular-ui-kit/ripple';

import { ConfirmModalComponent } from '../confirm-modal/confirm-modal.component';

import { ProjectApi, ProjectUser } from '../../../models/project-api';
import { ProjectRequest } from '../../../models/project/project-request';

import { ProjectApiService } from '../../../services/project-api.service';
import { UsersService } from '../../../services/users.service';
import { AuthService } from '../../../auth/auth.service';
import { mensagemErro } from '../../../auth/http-interceptor-service';

import { TaskStatus } from '../../../models/enum/TaskStatus';
import { TaskPriority } from '../../../models/enum/TaskPriority';

import Swal from 'sweetalert2';

@Component({
  selector: 'app-project-form-modal',
  imports: [
    FormsModule,
    MdbFormsModule,
    MdbRippleModule
  ],
  templateUrl: './project-form-modal.component.html',
  styleUrl: './project-form-modal.component.scss'
})
export class ProjectFormModalComponent implements OnInit {

  name = '';
  description = '';
  ownerId: number | null = null;
  deadLine = '';

  project?: ProjectApi;

  users: ProjectUser[] = [];

  status: TaskStatus = TaskStatus.PENDENTE;
  priority: TaskPriority = TaskPriority.MEDIA;

  saving = false;

  constructor(
    public modalRef: MdbModalRef<ProjectFormModalComponent>,
    private modalService: MdbModalService,
    private projectApi: ProjectApiService,
    private userService: UsersService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {

    this.loadUsers();

    if (this.project) {
      this.name = this.project.name;
      this.description = this.project.description;
      this.ownerId = this.project.ownerId;
      this.deadLine = this.project.deadLine;
      this.status = this.project.status as TaskStatus;
      this.priority = this.project.priority as TaskPriority;
    }
  }

  save(): void {

    if (!this.name.trim()) {
      Swal.fire(
        'Atenção',
        'Informe o título do projeto.',
        'warning'
      );
      return;
    }

    if (this.ownerId === null) {
      Swal.fire(
        'Atenção',
        'Selecione o responsável pelo projeto.',
        'warning'
      );
      return;
    }

    if (!this.deadLine) {
      Swal.fire(
        'Atenção',
        'Informe o prazo do projeto.',
        'warning'
      );
      return;
    }

    const today = new Date().toISOString().split('T')[0];

    const request: ProjectRequest = {
      name: this.name.trim(),
      description: this.description.trim(),
      status: this.status,
      priority: this.priority,
      startDate: this.project?.startDate ?? today,
      deadLine: this.deadLine,
      ownerId: this.ownerId
    };

    this.saving = true;

    if (this.project) {
      this.updateProject(request);
    } else {
      this.createProject(request);
    }
  }

  private createProject(request: ProjectRequest): void {

    this.projectApi.create(request).subscribe({

      next: () => {
        this.saving = false;

        Swal.fire(
          'Projeto criado',
          'O projeto foi criado com sucesso.',
          'success'
        );

        this.modalRef.close(true);
      },

      error: error => {
        this.saving = false;

        console.error('Erro ao criar projeto:', error);

        Swal.fire(
          'Erro',
          mensagemErro(error, 'Não foi possível criar o projeto.'),
          'error'
        );
      }
    });
  }

  private updateProject(request: ProjectRequest): void {

    if (!this.project) {
      return;
    }

    this.projectApi.update(
      this.project.id,
      request
    ).subscribe({

      next: () => {
        this.saving = false;

        Swal.fire(
          'Projeto atualizado',
          'As alterações foram salvas com sucesso.',
          'success'
        );

        this.modalRef.close(true);
      },

      error: error => {
        this.saving = false;

        console.error('Erro ao atualizar projeto:', error);

        Swal.fire(
          'Erro',
          mensagemErro(error, 'Não foi possível atualizar o projeto.'),
          'error'
        );
      }
    });
  }

  private loadUsers(): void {

    this.userService.listarDiretorio().subscribe({

      next: users => {

        const usuario = this.authService.usuario();
        if (!this.project && usuario && usuario.perfil !== 'ADMIN') {
          this.users = users.filter(user => user.id === usuario.id);
          this.ownerId = usuario.id;
        } else {
          this.users = users;
        }
      },

      error: error => {
        console.error('Erro ao carregar usuários:', error);

        Swal.fire(
          'Erro',
          'Não foi possível carregar os responsáveis.',
          'error'
        );
      }
    });
  }

  openArchiveConfirm(): void {

    const ref = this.modalService.open(
      ConfirmModalComponent,
      {
        modalClass: 'modal-dialog-centered modal-sm',
        data: {
          title: 'Arquivar projeto?',
          message:
            'O projeto será movido para arquivados e poderá ser excluído definitivamente depois.',
          name: this.project?.name ?? this.name,
          confirmText: 'Arquivar projeto'
        }
      }
    );

    ref.onClose.subscribe(confirmed => {
      if (confirmed) {
        this.modalRef.close('archive');
      }
    });
  }

  openDeleteConfirm(): void {

    if (!this.project) {
      return;
    }

    const ref = this.modalService.open(
      ConfirmModalComponent,
      {
        modalClass: 'modal-dialog-centered modal-sm',
        data: {
          title: 'Excluir projeto?',
          message:
            'Essa ação removerá permanentemente o projeto.',
          name: this.project.name,
          confirmText: 'Excluir projeto'
        }
      }
    );

    ref.onClose.subscribe(confirmed => {

      if (!confirmed || !this.project) {
        return;
      }

      this.projectApi.delete(
        this.project.id
      ).subscribe({

        next: () => {

          Swal.fire(
            'Projeto excluído',
            'O projeto foi removido.',
            'success'
          );

          this.modalRef.close(true);
        },

        error: error => {

          console.error(
            'Erro ao excluir projeto:',
            error
          );

          Swal.fire(
            'Erro',
            mensagemErro(error, 'Não foi possível excluir o projeto.'),
            'error'
          );
        }
      });
    });
  }
}