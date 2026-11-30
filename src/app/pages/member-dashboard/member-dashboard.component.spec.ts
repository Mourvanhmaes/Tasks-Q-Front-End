import { ComponentFixture, TestBed } from '@angular/core/testing';
import Swal from 'sweetalert2';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MemberDashboardComponent } from './member-dashboard.component';
import { UsuarioLogado } from '../../auth/auth.service';
import { DashboardProject, DashboardTask } from '../../models/dashboard-api';

const API = 'http://localhost:8080/api';
const membro: UsuarioLogado = { id: 7, nome: 'Maria Membro', email: 'm@example.test', cargo: 'Estudante', perfil: 'MEMBRO' };

function task(id: number, assigneeId: number, status: DashboardTask['status']): DashboardTask {
  return { id, title: `T${id}`, description: '', status, priority: 'MEDIA', assigneeId, creatorId: 1, deadLine: '2026-12-31', completedAt: null };
}

function project(id: number, ownerId: number, status: DashboardProject['status'] = 'ANDAMENTO'): DashboardProject {
  return { id, name: `P${id}`, description: '', status, priority: 'MEDIA', startDate: '2026-01-01', deadLine: '2026-12-31', ownerId };
}

describe('MemberDashboardComponent', () => {
  let http: HttpTestingController;
  let component: MemberDashboardComponent;
  let fixture: ComponentFixture<MemberDashboardComponent>;
  let swal: jasmine.Spy;

  function texto(): string {
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  beforeEach(() => {
    swal = spyOn(Swal, 'fire').and.resolveTo({} as never);
    localStorage.clear();
    localStorage.setItem('tasks-q-auth-token', 'jwt');
    localStorage.setItem('tasks-q-user', JSON.stringify(membro));

    TestBed.configureTestingModule({
      imports: [MemberDashboardComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MemberDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  function responderTudo(): void {
    http.expectOne(`${API}/task/user/7`).flush([
      task(1, 7, 'PENDENTE'), task(2, 7, 'ANDAMENTO'), task(3, 7, 'CONCLUIDO'), task(4, 7, 'ATRASADA')
    ]);
    // P1: dono e o membro. P2: tem tarefa do membro. P3: sem vinculo.
    http.expectOne(`${API}/project/all`).flush([project(1, 7), project(2, 99), project(3, 99)]);
    http.expectOne(`${API}/task/project/1`).flush([task(10, 50, 'CONCLUIDO')]);
    http.expectOne(`${API}/task/project/2`).flush([task(1, 7, 'PENDENTE')]);
    http.expectOne(`${API}/task/project/3`).flush([task(11, 50, 'PENDENTE')]);
    http.expectOne(`${API}/usuarios/7`).flush({ id: 7, nome: 'Maria Membro', xp: 120, elo: 'JUNIOR', cargo: { id: 2, nome: 'Estudante' } });
    http.expectOne(`${API}/feriados`).flush([]);
  }

  it('usa apenas endpoints permitidos ao MEMBRO (nunca a listagem completa de usuarios)', () => {
    responderTudo();

    const urlsAdmin = [`${API}/usuarios`, `${API}/task/all`];
    const chamadasAdmin = http.match(req => urlsAdmin.includes(req.url));
    expect(chamadasAdmin.length).withContext('endpoints exclusivos de ADMIN chamados').toBe(0);
    expect(() => http.verify()).not.toThrow();
    expect(component.estadoProjetos).toBe('pronto');
    expect(component.estadoTarefas).toBe('pronto');
  });

  it('enquanto carrega nao mostra numeros nem a mensagem de lista vazia', () => {
    expect(component.estadoProjetos).toBe('carregando');
    expect(texto()).toContain('Carregando seus projetos');
    expect(texto()).not.toContain('Você ainda não lidera projetos');
  });

  it('com resultado vazio mostra a mensagem de nenhum projeto', () => {
    http.expectOne(`${API}/task/user/7`).flush([]);
    http.expectOne(`${API}/project/all`).flush([project(3, 99)]);
    http.expectOne(`${API}/task/project/3`).flush([task(11, 50, 'PENDENTE')]);
    http.expectOne(`${API}/usuarios/7`).flush({ id: 7, xp: 0, elo: 'INICIANTE' });
    http.expectOne(`${API}/feriados`).flush([]);

    expect(component.estadoProjetos).toBe('pronto');
    expect(texto()).toContain('Você ainda não lidera projetos');
  });

  it('falha ao carregar projetos encerra o carregamento e mostra erro, nao lista vazia', () => {
    http.expectOne(`${API}/task/user/7`).flush([task(1, 7, 'PENDENTE')]);
    http.expectOne(`${API}/project/all`).flush(null, { status: 500, statusText: 'Erro' });

    expect(component.estadoProjetos).toBe('erro');
    expect(texto()).toContain('Não foi possível carregar seus projetos');
    expect(texto()).not.toContain('Carregando seus projetos');
    expect(texto()).not.toContain('Você ainda não lidera projetos');
    expect(component.statCards.find(card => card.title === 'Meus Projetos Ativos')?.value).toBe('--');
    expect(swal).toHaveBeenCalledTimes(1);
  });

  it('falha nas tarefas de um projeto tambem e tratada como erro', () => {
    http.expectOne(`${API}/project/all`).flush([project(1, 7)]);
    http.expectOne(`${API}/task/project/1`).flush(null, { status: 500, statusText: 'Erro' });

    expect(component.estadoProjetos).toBe('erro');
    expect(texto()).not.toContain('Você ainda não lidera projetos');
  });

  it('falha ao carregar as tarefas do membro nao exibe contagens zeradas', () => {
    http.expectOne(`${API}/task/user/7`).flush(null, { status: 500, statusText: 'Erro' });

    expect(component.estadoTarefas).toBe('erro');
    const pendentes = component.statCards.find(card => card.title === 'Minhas Tarefas Pendentes');
    expect(pendentes?.value).toBe('--');
    expect(pendentes?.trendLabel).toBe('Erro ao carregar');
    expect(component.taskSummary).toEqual([]);
    expect(texto()).toContain('Não foi possível carregar suas tarefas');
  });

  it('mostra so as tarefas atribuidas ao membro', () => {
    responderTudo();

    const pendentes = component.statCards.find(card => card.title === 'Minhas Tarefas Pendentes');
    expect(pendentes?.value).toBe('3');
    expect(pendentes?.total).toBe('de 4 no total');
    expect(component.taskSummary.map(item => item.count)).toEqual(['1', '1', '1']);
  });

  it('lista os projetos que o membro lidera ou em que tem tarefa', () => {
    responderTudo();

    expect(component.projects.map(item => item.title)).toEqual(['P1', 'P2']);
    expect(component.projects[0].membersLabel).toBe('Você é o responsável');
    expect(component.statCards.find(card => card.title === 'Meus Projetos Ativos')?.value).toBe('2');
  });

  it('exibe o XP e o elo do proprio usuario', () => {
    responderTudo();

    expect(component.perfil?.xp).toBe(120);
    expect(component.eloLabel).toBe('Júnior');
  });
});
