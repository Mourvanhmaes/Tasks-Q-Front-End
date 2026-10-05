import { Injectable, computed, signal } from '@angular/core';
import {
  BoardColumn,
  TASK_STATUSES,
  Task,
  TaskStatus
} from '../models/task';
import { Project } from '../models/project';
import { Users } from '../models/users';

@Injectable({
  providedIn: 'root'
})
export class TasksService {

  readonly projects: Project[] = [
    { id: 'p1', name: 'Portal do Cliente', ownerId: 'u1' },
    { id: 'p2', name: 'App Mobile Cabanos', ownerId: 'u2' },
    { id: 'p3', name: 'Site Institucional', ownerId: 'u1' },
    { id: 'p4', name: 'Campanha de Doacao Natalina', ownerId: 'u3' }
  ];

  private readonly _tasks = signal<Task[]>([]);

  readonly tasks = this._tasks.asReadonly();

  readonly columns = computed<BoardColumn[]>(() =>
    TASK_STATUSES.map(({ status, title }) => ({
      status,
      title,
      modifier: `board-column--${status}`,
      tasks: this._tasks().filter(task => task.status === status)
    }))
  );

  replaceTasks(tasks: Task[]): void {
    this._tasks.set(tasks);
  }

  getById(id: string): Task | undefined {
    return this._tasks().find(task => task.id === id);
  }

  getProject(task: Task): Project | undefined {
    return this.projects.find(
      project => project.id === task.projectId
    );
  }

  getAssignee(_task: Task): Users | undefined {
    return undefined;
  }

  canConclude(task: Task, user: Users): boolean {
    return (
      user.role === 'admin' ||
      this.getProject(task)?.ownerId === user.id
    );
  }

  moveTask(taskId: string, status: TaskStatus): void {
    this.update(
      taskId,
      task =>
        task.concluded
          ? task
          : { ...task, status }
    );
  }

  concludeTask(taskId: string, user: Users): void {
    this.update(taskId, task => {

      if (
        task.concluded ||
        task.status !== 'done' ||
        !this.canConclude(task, user)
      ) {
        return task;
      }

      return {
        ...task,
        concluded: true,
        concludedById: user.id,
        concludedAtLabel: this.today()
      };
    });
  }

  reopenTask(taskId: string, user: Users): void {
    this.update(taskId, task => {

      if (
        !task.concluded ||
        !this.canConclude(task, user)
      ) {
        return task;
      }

      return {
        ...task,
        status: 'doing',
        concluded: false,
        concludedById: undefined,
        concludedAtLabel: undefined
      };
    });
  }

  private update(
    taskId: string,
    change: (task: Task) => Task
  ): void {

    this._tasks.update(tasks =>
      tasks.map(task =>
        task.id === taskId
          ? change(task)
          : task
      )
    );
  }

  private today(): string {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(new Date());
  }
}