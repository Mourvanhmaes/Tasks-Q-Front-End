import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { MdbModalService } from 'mdb-angular-ui-kit/modal';
import { of } from 'rxjs';
import { TasksComponent } from './tasks.component';
import { AuthService, UsuarioLogado } from '../../auth/auth.service';
import { TaskApiService } from '../../services/task-api.service';
import { Task } from '../../models/task';
import { TaskResponse } from '../../models/task/task-response';

const membro: UsuarioLogado = { id: 7, nome: 'Maria', email: 'm@example.test', cargo: 'Dev', perfil: 'MEMBRO' };
const admin: UsuarioLogado = { id: 1, nome: 'Ana', email: 'a@example.test', cargo: 'Gestão', perfil: 'ADMIN' };

function tarefa(parcial: Partial<Task> = {}): Task {
  return {
    id: '10', title: 'T', description: 'D', priority: 'media', status: 'todo',
    projectId: '3', assigneeId: '50', creatorId: '51', dueLabel: '2026-12-31',
    overdue: false, xp: 0, concluded: false, ...parcial
  };
}

describe('TasksComponent (acoes por permissao)', () => {
  let component: TasksComponent;
  let api: jasmine.SpyObj<TaskApiService>;

  function logar(usuario: UsuarioLogado): void {
    localStorage.setItem('tasks-q-auth-token', 'jwt');
    localStorage.setItem('tasks-q-user', JSON.stringify(usuario));
  }

  function criar(): void {
    api = jasmine.createSpyObj<TaskApiService>('TaskApiService', ['start', 'update', 'listProjects', 'listUsers', 'listByProject']);
    api.start.and.returnValue(of({} as never as TaskResponse));
    api.update.and.returnValue(of({} as never as TaskResponse));
    api.listProjects.and.returnValue(of([]));
    api.listUsers.and.returnValue(of([]));

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: TaskApiService, useValue: api },
        { provide: MdbModalService, useValue: {} }
      ]
    });
    TestBed.inject(AuthService);
    component = TestBed.runInInjectionContext(() => new TasksComponent());
    // Projeto 3 pertence ao usuario 52.
    component.projects = [{ id: 3, name: 'P', ownerId: 52 }];
  }

  afterEach(() => localStorage.clear());

  it('MEMBRO sem vinculo com a tarefa nao ve acoes de mover, editar ou concluir', () => {
    logar(membro);
    criar();
    const t = tarefa({ status: 'doing' });

    expect(component.moveOptions(t)).toEqual([]);
    expect(component.canEdit(t)).toBeFalse();
    expect(component.canConclude(t)).toBeFalse();
  });

  it('MEMBRO responsavel pode apenas iniciar a tarefa', () => {
    logar(membro);
    criar();

    expect(component.moveOptions(tarefa({ assigneeId: '7' })).map(o => o.status)).toEqual(['doing']);
    expect(component.moveOptions(tarefa({ assigneeId: '7', status: 'doing' }))).toEqual([]);
    expect(component.canEdit(tarefa({ assigneeId: '7' }))).toBeFalse();
  });

  it('MEMBRO criador pode voltar a tarefa, mas so o dono do projeto conclui', () => {
    logar(membro);
    criar();

    expect(component.moveOptions(tarefa({ creatorId: '7', status: 'doing' })).map(o => o.status)).toEqual(['todo']);
    expect(component.canEdit(tarefa({ creatorId: '7' }))).toBeTrue();
  });

  it('ADMIN ve todas as acoes', () => {
    logar(admin);
    criar();

    expect(component.moveOptions(tarefa({ status: 'doing' })).map(o => o.status)).toEqual(['todo', 'done']);
    expect(component.canEdit(tarefa())).toBeTrue();
    expect(component.canConclude(tarefa())).toBeTrue();
  });

  it('mover para "Em andamento" usa PUT /task/start (aceito para o responsavel)', () => {
    logar(membro);
    criar();

    component.move(tarefa({ assigneeId: '7' }), 'doing');

    expect(api.start).toHaveBeenCalledWith(10);
    expect(api.update).not.toHaveBeenCalled();
  });
});
