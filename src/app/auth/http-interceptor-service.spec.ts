import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { httpInterceptor } from './http-interceptor-service';
import { AuthService } from './auth.service';

const API = 'http://localhost:8080/api/';

describe('httpInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let router: Router;
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('tasks-q-auth-token', 'jwt-valido');
    localStorage.setItem('tasks-q-user', JSON.stringify({ id: 7, nome: 'Maria', email: 'm@example.test', cargo: 'Dev', perfil: 'MEMBRO' }));

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([httpInterceptor])),
        provideHttpClientTesting()
      ]
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    auth = TestBed.inject(AuthService);
    spyOn(router, 'navigate').and.resolveTo(true);
  });

  afterEach(() => {
    backend.verify();
    localStorage.clear();
  });

  it('envia Authorization Bearer para rotas privadas da API', () => {
    http.get(API + 'task/all').subscribe();
    expect(backend.expectOne(API + 'task/all').request.headers.get('Authorization')).toBe('Bearer jwt-valido');
  });

  it('nao envia token no login nem para outros dominios', () => {
    http.post(API + 'auth/login', {}).subscribe();
    http.get('https://example.test/externo').subscribe();
    expect(backend.expectOne(API + 'auth/login').request.headers.has('Authorization')).toBeFalse();
    expect(backend.expectOne('https://example.test/externo').request.headers.has('Authorization')).toBeFalse();
  });

  it('401 limpa a sessao e redireciona para o login', () => {
    http.get(API + 'auth/me').subscribe({ error: () => undefined });
    backend.expectOne(API + 'auth/me').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.getToken()).toBeNull();
    expect(auth.usuario()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('403 ao carregar dados mantem a sessao e abre a tela de acesso negado', () => {
    http.get(API + 'usuarios').subscribe({ error: () => undefined });
    backend.expectOne(API + 'usuarios').flush(null, { status: 403, statusText: 'Forbidden' });

    expect(auth.getToken()).toBe('jwt-valido');
    expect(auth.obterId()).toBe(7);
    expect(router.navigate).toHaveBeenCalledWith(['/acesso-negado'], { skipLocationChange: true });
  });

  it('403 em uma acao mantem a sessao e deixa a tela tratar o erro', () => {
    let status = 0;
    http.post(API + 'cargos', { nome: 'x' }).subscribe({ error: e => status = e.status });
    backend.expectOne(API + 'cargos').flush(null, { status: 403, statusText: 'Forbidden' });

    expect(status).toBe(403);
    expect(auth.getToken()).toBe('jwt-valido');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
