import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService, UsuarioLogado } from './auth.service';

const ME_URL = 'http://localhost:8080/api/auth/me';
const LOGIN_URL = 'http://localhost:8080/api/auth/login';

const membro: UsuarioLogado = { id: 7, nome: 'Maria Membro', email: 'maria@example.test', cargo: 'Dev', perfil: 'MEMBRO' };
const admin: UsuarioLogado = { id: 1, nome: 'Ana Admin', email: 'ana@example.test', cargo: 'Gestão', perfil: 'ADMIN' };

function criarServico(): { service: AuthService; http: HttpTestingController } {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()]
  });
  return { service: TestBed.inject(AuthService), http: TestBed.inject(HttpTestingController) };
}

describe('AuthService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('login guarda token, id e perfil e envia a senha sem alteracao', () => {
    const { service, http } = criarServico();

    service.login('  maria@example.test ', ' senha com espaco ').subscribe();
    const req = http.expectOne(LOGIN_URL);
    expect(req.request.body).toEqual({ email: 'maria@example.test', senha: ' senha com espaco ' });
    req.flush({ token: 'jwt-membro', usuario: membro });

    expect(service.getToken()).toBe('jwt-membro');
    expect(service.obterId()).toBe(7);
    expect(service.obterPerfil()).toBe('MEMBRO');
    expect(service.ehAdmin()).toBeFalse();
    expect(JSON.parse(localStorage.getItem('tasks-q-user')!).id).toBe(7);
    http.verify();
  });

  it('logout limpa todos os dados da sessao', () => {
    localStorage.setItem('tasks-q-auth-token', 'jwt');
    localStorage.setItem('tasks-q-user', JSON.stringify(admin));
    localStorage.setItem('tasks-q-profile', 'ADMIN');
    const { service } = criarServico();

    service.logout();

    expect(service.getToken()).toBeNull();
    expect(service.usuario()).toBeNull();
    expect(localStorage.getItem('tasks-q-user')).toBeNull();
    expect(localStorage.getItem('tasks-q-profile')).toBeNull();
  });

  it('restaurarSessao sem token devolve null sem chamar a API', () => {
    const { service, http } = criarServico();
    let resultado: UsuarioLogado | null | undefined;

    service.restaurarSessao().subscribe(u => resultado = u);

    expect(resultado).toBeNull();
    http.expectNone(ME_URL);
  });

  it('restaurarSessao valida com /me uma unica vez e atualiza os dados', () => {
    localStorage.setItem('tasks-q-auth-token', 'jwt');
    localStorage.setItem('tasks-q-user', 'Nome no formato antigo');
    const { service, http } = criarServico();
    const resultados: (UsuarioLogado | null)[] = [];

    service.restaurarSessao().subscribe(u => resultados.push(u));
    service.restaurarSessao().subscribe(u => resultados.push(u));
    http.expectOne(ME_URL).flush(admin);
    service.restaurarSessao().subscribe(u => resultados.push(u));

    expect(resultados.map(u => u?.id)).toEqual([1, 1, 1]);
    expect(service.obterPerfil()).toBe('ADMIN');
    http.verify();
  });

  it('restaurarSessao com token expirado (401) limpa a sessao', () => {
    localStorage.setItem('tasks-q-auth-token', 'expirado');
    localStorage.setItem('tasks-q-user', JSON.stringify(membro));
    const { service, http } = criarServico();
    let resultado: UsuarioLogado | null | undefined;

    service.restaurarSessao().subscribe(u => resultado = u);
    http.expectOne(ME_URL).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(resultado).toBeNull();
    expect(service.getToken()).toBeNull();
    expect(service.usuario()).toBeNull();
  });

  it('restaurarSessao com API indisponivel mantem os dados salvos', () => {
    localStorage.setItem('tasks-q-auth-token', 'jwt');
    localStorage.setItem('tasks-q-user', JSON.stringify(membro));
    const { service, http } = criarServico();
    let resultado: UsuarioLogado | null | undefined;

    service.restaurarSessao().subscribe(u => resultado = u);
    http.expectOne(ME_URL).error(new ProgressEvent('error'), { status: 0 });

    expect(resultado?.id).toBe(7);
    expect(service.getToken()).toBe('jwt');
  });

  it('atualizarDadosCadastrais troca nome, e-mail e cargo sem mexer em id e perfil', () => {
    localStorage.setItem('tasks-q-auth-token', 'jwt');
    localStorage.setItem('tasks-q-user', JSON.stringify(membro));
    const { service } = criarServico();

    service.atualizarDadosCadastrais({ nome: 'Maria Nova', email: 'nova@example.test', cargo: 'Tech Lead' });

    expect(service.usuario()).toEqual({ ...membro, nome: 'Maria Nova', email: 'nova@example.test', cargo: 'Tech Lead' });
    expect(JSON.parse(localStorage.getItem('tasks-q-user')!).nome).toBe('Maria Nova');
  });

  it('atualizarDadosCadastrais sem sessao nao cria usuario', () => {
    const { service } = criarServico();

    service.atualizarDadosCadastrais({ nome: 'X', email: 'x@example.test', cargo: 'Y' });

    expect(service.usuario()).toBeNull();
  });

  it('rotaInicial depende do perfil', () => {
    const { service } = criarServico();
    expect(service.rotaInicial('ADMIN')).toBe('/admin/dashboard');
    expect(service.rotaInicial('MEMBRO')).toBe('/dashboard');
  });
});
