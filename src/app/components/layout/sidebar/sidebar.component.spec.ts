import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SidebarComponent } from './sidebar.component';
import { UsuarioLogado } from '../../../auth/auth.service';

const membro: UsuarioLogado = { id: 7, nome: 'Maria', email: 'm@example.test', cargo: 'Estudante', perfil: 'MEMBRO' };
const admin: UsuarioLogado = { id: 1, nome: 'Ana', email: 'a@example.test', cargo: 'Estudante', perfil: 'ADMIN' };

function renderizar(usuario: UsuarioLogado): HTMLElement {
  localStorage.setItem('tasks-q-auth-token', 'jwt');
  localStorage.setItem('tasks-q-user', JSON.stringify(usuario));
  TestBed.configureTestingModule({
    imports: [SidebarComponent],
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
  });
  const fixture = TestBed.createComponent(SidebarComponent);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

function links(el: HTMLElement): string[] {
  return Array.from(el.querySelectorAll('.sidebar__nav a')).map(a => a.getAttribute('href') ?? '');
}

describe('SidebarComponent (menu pelo perfil da sessao)', () => {
  afterEach(() => localStorage.clear());

  it('MEMBRO ve o proprio dashboard e nao ve a gestao de usuarios', () => {
    const el = renderizar(membro);
    expect(links(el)).toEqual(['/dashboard', '/tasks', '/projects']);
  });

  it('ADMIN ve o dashboard administrativo e a gestao de usuarios (o cargo nao interfere)', () => {
    const el = renderizar(admin);
    expect(links(el)).toEqual(['/admin/dashboard', '/tasks', '/projects', '/admin/users']);
  });
});
