import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { MdbModalService } from 'mdb-angular-ui-kit/modal';
import { of } from 'rxjs';
import Swal from 'sweetalert2';
import { ProfileComponent } from './profile.component';
import { AuthService, UsuarioLogado } from '../../auth/auth.service';
import { UsersService } from '../../services/users.service';
import { UserApiResponse } from '../../models/users';

const ME_URL = 'http://localhost:8080/api/auth/me';

const membro: UsuarioLogado = { id: 7, nome: 'Maria', email: 'm@example.test', cargo: 'Dev', perfil: 'MEMBRO' };

function respostaPut(parcial: Partial<UserApiResponse> = {}): UserApiResponse {
  return {
    id: 7,
    nome: 'Maria Editada',
    email: 'editada@example.test',
    urlAvatar: null,
    cargo: { id: 3, nome: 'Dev Sênior' },
    status: 'ATIVO',
    xp: 0,
    elo: 'INICIANTE',
    createdAt: '2026-01-01T00:00:00',
    updatedAt: '2026-01-02T00:00:00',
    ...parcial
  };
}

describe('ProfileComponent.aposEditarPerfil', () => {
  let component: ProfileComponent;
  let auth: AuthService;
  let http: HttpTestingController;
  let swal: jasmine.Spy;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('tasks-q-auth-token', 'jwt');
    localStorage.setItem('tasks-q-user', JSON.stringify(membro));

    const usersService = jasmine.createSpyObj<UsersService>('UsersService', ['buscarPorId']);
    usersService.buscarPorId.and.callFake(id => of(respostaPut({ id })));

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: UsersService, useValue: usersService },
        { provide: MdbModalService, useValue: {} },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '7' })) } }
      ]
    });

    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    component = TestBed.runInInjectionContext(() => new ProfileComponent(
      TestBed.inject(ActivatedRoute),
      TestBed.inject(UsersService),
      TestBed.inject(MdbModalService)
    ));
    swal = spyOn(Swal, 'fire').and.resolveTo({} as never);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('atualiza nome, e-mail e cargo da sessao e confirma com /me', () => {
    component.aposEditarPerfil(respostaPut());

    expect(auth.usuario()).toEqual({ ...membro, nome: 'Maria Editada', email: 'editada@example.test', cargo: 'Dev Sênior' });

    http.expectOne(ME_URL).flush({ ...membro, nome: 'Maria do Servidor', cargo: 'Dev Sênior' });

    expect(auth.usuario()?.nome).toBe('Maria do Servidor');
    expect(swal).not.toHaveBeenCalled();
  });

  it('avisa o usuario quando /me falha, mantendo os dados salvos', () => {
    component.aposEditarPerfil(respostaPut());

    http.expectOne(ME_URL).error(new ProgressEvent('error'), { status: 0 });

    expect(swal).toHaveBeenCalledWith('Perfil salvo', jasmine.stringContaining('não foi possível confirmar'), 'warning');
    expect(auth.usuario()?.nome).toBe('Maria Editada');
  });

  it('nao exibe aviso proprio em 401 (o interceptor encerra a sessao)', () => {
    component.aposEditarPerfil(respostaPut());

    http.expectOne(ME_URL).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(swal).not.toHaveBeenCalled();
  });

  it('ao editar outro usuario (ADMIN) nao altera a sessao nem chama /me', () => {
    component.aposEditarPerfil(respostaPut({ id: 99, nome: 'Outro' }));

    http.expectNone(ME_URL);
    expect(auth.usuario()).toEqual(membro);
  });
});
