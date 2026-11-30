import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, convertToParamMap, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable, firstValueFrom, of } from 'rxjs';
import { authGuard, guestGuard, profileGuard } from './auth.guard';
import { AuthService, UsuarioLogado } from './auth.service';

const membro: UsuarioLogado = { id: 7, nome: 'Maria', email: 'm@example.test', cargo: 'Dev', perfil: 'MEMBRO' };
const admin: UsuarioLogado = { id: 1, nome: 'Ana', email: 'a@example.test', cargo: 'Gestão', perfil: 'ADMIN' };

function rota(data: Record<string, unknown> = {}, params: Record<string, string> = {}): ActivatedRouteSnapshot {
  return { data, paramMap: convertToParamMap(params) } as unknown as ActivatedRouteSnapshot;
}

describe('guards de rota', () => {
  let auth: AuthService;
  let router: Router;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  function sessao(usuario: UsuarioLogado | null): void {
    spyOn(auth, 'restaurarSessao').and.returnValue(of(usuario));
    spyOn(auth, 'usuario').and.returnValue(usuario);
  }

  async function executar(guard: typeof authGuard, snapshot: ActivatedRouteSnapshot): Promise<boolean | UrlTree> {
    const resultado = TestBed.runInInjectionContext(() => guard(snapshot, state));
    const valor = resultado instanceof Observable ? await firstValueFrom(resultado) : await resultado;
    return valor as boolean | UrlTree;
  }

  function url(resultado: boolean | UrlTree): string {
    return resultado instanceof UrlTree ? router.serializeUrl(resultado) : String(resultado);
  }

  describe('authGuard', () => {
    it('sem sessao valida redireciona para o login', async () => {
      sessao(null);
      expect(url(await executar(authGuard, rota()))).toBe('/login');
    });

    it('MEMBRO em rota de ADMIN vai para a pagina inicial do membro', async () => {
      sessao(membro);
      expect(url(await executar(authGuard, rota({ perfis: ['ADMIN'] })))).toBe('/dashboard');
    });

    it('MEMBRO acessa o dashboard do membro', async () => {
      sessao(membro);
      expect(await executar(authGuard, rota({ perfis: ['MEMBRO'] }))).toBeTrue();
    });

    it('ADMIN no dashboard do membro vai para o dashboard administrativo', async () => {
      sessao(admin);
      expect(url(await executar(authGuard, rota({ perfis: ['MEMBRO'] })))).toBe('/admin/dashboard');
    });

    it('o cargo nao concede acesso: MEMBRO com cargo "Estudante" continua barrado na gestao', async () => {
      sessao({ ...membro, cargo: 'Estudante' });
      expect(url(await executar(authGuard, rota({ perfis: ['ADMIN'] })))).toBe('/dashboard');
    });

    it('o cargo nao retira acesso: ADMIN com cargo "Estudante" entra na gestao', async () => {
      sessao({ ...admin, cargo: 'Estudante' });
      expect(await executar(authGuard, rota({ perfis: ['ADMIN'] }))).toBeTrue();
    });

    it('ADMIN acessa rota de ADMIN', async () => {
      sessao(admin);
      expect(await executar(authGuard, rota({ perfis: ['ADMIN'] }))).toBeTrue();
    });

    it('MEMBRO acessa rota comum', async () => {
      sessao(membro);
      expect(await executar(authGuard, rota())).toBeTrue();
    });
  });

  describe('guestGuard', () => {
    it('usuario logado no login vai para a sua pagina inicial', async () => {
      sessao(admin);
      expect(url(await executar(guestGuard, rota()))).toBe('/admin/dashboard');
    });

    it('MEMBRO logado no login vai para o dashboard do membro', async () => {
      sessao(membro);
      expect(url(await executar(guestGuard, rota()))).toBe('/dashboard');
    });

    it('visitante permanece no login', async () => {
      sessao(null);
      expect(await executar(guestGuard, rota())).toBeTrue();
    });
  });

  describe('profileGuard', () => {
    it('MEMBRO abre o proprio perfil', async () => {
      sessao(membro);
      expect(await executar(profileGuard, rota({}, { id: '7' }))).toBeTrue();
    });

    it('MEMBRO tentando outro perfil e levado ao proprio', async () => {
      sessao(membro);
      expect(url(await executar(profileGuard, rota({}, { id: '1' })))).toBe('/profile/7');
    });

    it('ADMIN abre perfil de outro usuario', async () => {
      sessao(admin);
      expect(await executar(profileGuard, rota({}, { id: '7' }))).toBeTrue();
    });

    it('/perfil sem id abre o perfil do usuario autenticado', async () => {
      sessao(membro);
      expect(url(await executar(profileGuard, rota()))).toBe('/profile/7');
    });
  });
});
