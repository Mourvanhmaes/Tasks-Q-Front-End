import { Component, computed, inject } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { MdbModalRef, MdbModalService } from 'mdb-angular-ui-kit/modal';
import { MdbRippleModule } from 'mdb-angular-ui-kit/ripple';
import { TASK_STATUSES, Task, TaskStatus } from '../../../models/task';
import { TasksService } from '../../../services/tasks.service';
import { TaskApiService } from '../../../services/task-api.service';
import { mensagemErro } from '../../../auth/http-interceptor-service';
import { TaskFormModalComponent } from '../task-form-modal/task-form-modal.component';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-task-detail-modal',
  imports: [
    MdbRippleModule,
    TitleCasePipe
  ],
  templateUrl: './task-detail-modal.component.html',
  styleUrl: './task-detail-modal.component.scss'
})
export class TaskDetailModalComponent {

  taskId = '';
  podeConcluir = false;
  podeAlterar = false;

  readonly statuses = TASK_STATUSES;

  private readonly tasksService = inject(TasksService);
  private readonly taskApi = inject(TaskApiService);
  private readonly modalService = inject(MdbModalService);

  readonly task = computed(() =>
    this.tasksService
      .tasks()
      .find(task => task.id === this.taskId)
  );

  constructor(
    public modalRef: MdbModalRef<TaskDetailModalComponent>
  ) {}

  assigneeName(task: Task): string {
    const assignee = this.tasksService.getAssignee(task);

    return assignee?.name ?? 'Sem responsável';
  }

  assigneeInitials(task: Task): string {
    const assignee = this.tasksService.getAssignee(task);

    return assignee?.initials ?? '--';
  }

  projectName(task: Task): string {
    const project = this.tasksService.getProject(task);

    return project?.name ?? '';
  }

  canConclude(_task: Task): boolean {
    return this.podeConcluir;
  }

  changeStatus(event: Event, task: Task): void {
    const select = event.target as HTMLSelectElement;
    const status = select.value as TaskStatus;

    this.taskApi.update({
      id: Number(task.id),
      title: task.title,
      description: task.description,
      status: this.statusToApi(status),
      priority: task.priority.toUpperCase() as
        'BAIXA' | 'MEDIA' | 'ALTA',
      assigneeId: Number(task.assigneeId),
      deadLine: task.dueLabel,
      projectId: Number(task.projectId)
    }).subscribe({
      next: () => {
        this.modalRef.close(true);
      },
      error: (erro: unknown) => {
        Swal.fire(
          'Erro',
          mensagemErro(erro, 'Não foi possível alterar o status.'),
          'error'
        );
      }
    });
  }

  conclude(task: Task): void {
    this.taskApi.completed(Number(task.id)).subscribe({
      next: () => {
        this.modalRef.close(true);
      },
      error: (erro: unknown) => {
        Swal.fire(
          'Erro',
          mensagemErro(erro, 'Não foi possível concluir a tarefa.'),
          'error'
        );
      }
    });
  }

  reopen(task: Task): void {
    this.taskApi.start(Number(task.id)).subscribe({
      next: () => {
        this.modalRef.close(true);
      },
      error: (erro: unknown) => {
        Swal.fire(
          'Erro',
          mensagemErro(erro, 'Não foi possível reabrir a tarefa.'),
          'error'
        );
      }
    });
  }

  delete(task: Task): void {
    Swal.fire({
      title: 'Excluir tarefa?',
      text: 'Esta ação não pode ser desfeita.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Excluir',
      cancelButtonText: 'Cancelar'
    }).then(result => {

      if (!result.isConfirmed) {
        return;
      }

      this.taskApi.delete(Number(task.id)).subscribe({
        next: () => {

          const remainingTasks = this.tasksService
            .tasks()
            .filter(item => item.id !== task.id);

          this.tasksService.replaceTasks(remainingTasks);

          Swal.fire(
            'Excluída',
            'A tarefa foi removida.',
            'success'
          );

          this.modalRef.close(true);
        },

        error: (erro: unknown) => {
          Swal.fire(
            'Erro',
            mensagemErro(erro, 'Não foi possível excluir a tarefa.'),
            'error'
          );
        }
      });
    });
  }

  edit(task: Task): void {
    const modal = this.modalService.open(
      TaskFormModalComponent,
      {
        modalClass: 'modal-dialog-centered modal-lg',
        data: { task }
      }
    );

    modal.onClose.subscribe(result => {
      if (result) {
        this.modalRef.close(true);
      }
    });
  }

  private statusToApi(
    status: TaskStatus
  ): 'PENDENTE' | 'ANDAMENTO' | 'CONCLUIDO' | 'ATRASADA' {

    switch (status) {

      case 'todo':
        return 'PENDENTE';

      case 'doing':
        return 'ANDAMENTO';

      case 'done':
        return 'CONCLUIDO';

      case 'blocked':
        return 'ATRASADA';

      default:
        return 'PENDENTE';
    }
  }
}
