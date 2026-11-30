import { UsuarioLogado } from './auth.service';
import {
  VinculosTarefa,
  podeAlterarTarefa,
  podeConcluirTarefa,
  podeGerenciarProjeto,
  podeIniciarTarefa
} from './permissoes';

const admin: UsuarioLogado = { id: 1, nome: 'Ana', email: 'a@example.test', cargo: 'Gestão', perfil: 'ADMIN' };
const membro: UsuarioLogado = { id: 7, nome: 'Maria', email: 'm@example.test', cargo: 'Dev', perfil: 'MEMBRO' };

function tarefa(parcial: Partial<VinculosTarefa> = {}): VinculosTarefa {
  return { creatorId: 50, assigneeId: 51, projectOwnerId: 52, temProjeto: true, ...parcial };
}

describe('permissoes (espelho das regras da API)', () => {
  describe('podeGerenciarProjeto', () => {
    it('libera ADMIN para qualquer projeto', () => {
      expect(podeGerenciarProjeto(admin, 99)).toBeTrue();
    });

    it('libera MEMBRO apenas no projeto do qual e dono', () => {
      expect(podeGerenciarProjeto(membro, 7)).toBeTrue();
      expect(podeGerenciarProjeto(membro, 99)).toBeFalse();
      expect(podeGerenciarProjeto(membro, undefined)).toBeFalse();
    });

    it('nega sem usuario logado', () => {
      expect(podeGerenciarProjeto(null, 7)).toBeFalse();
    });
  });

  describe('podeAlterarTarefa (update/delete)', () => {
    it('libera ADMIN, criador e dono do projeto', () => {
      expect(podeAlterarTarefa(admin, tarefa())).toBeTrue();
      expect(podeAlterarTarefa(membro, tarefa({ creatorId: 7 }))).toBeTrue();
      expect(podeAlterarTarefa(membro, tarefa({ projectOwnerId: 7 }))).toBeTrue();
    });

    it('nega o responsavel que nao e criador nem dono', () => {
      expect(podeAlterarTarefa(membro, tarefa({ assigneeId: 7 }))).toBeFalse();
    });
  });

  describe('podeIniciarTarefa (start)', () => {
    it('libera tambem o responsavel', () => {
      expect(podeIniciarTarefa(membro, tarefa({ assigneeId: 7 }))).toBeTrue();
      expect(podeIniciarTarefa(membro, tarefa({ creatorId: 7 }))).toBeTrue();
      expect(podeIniciarTarefa(membro, tarefa({ projectOwnerId: 7 }))).toBeTrue();
    });

    it('nega MEMBRO sem vinculo com a tarefa', () => {
      expect(podeIniciarTarefa(membro, tarefa())).toBeFalse();
    });
  });

  describe('podeConcluirTarefa (completed)', () => {
    it('com projeto: ADMIN, dono do projeto ou responsavel', () => {
      expect(podeConcluirTarefa(admin, tarefa())).toBeTrue();
      expect(podeConcluirTarefa(membro, tarefa({ projectOwnerId: 7 }))).toBeTrue();
      expect(podeConcluirTarefa(membro, tarefa({ creatorId: 7 }))).toBeFalse();
      expect(podeConcluirTarefa(membro, tarefa({ assigneeId: 7 }))).toBeTrue();
    });

    it('sem projeto: o criador pode concluir', () => {
      expect(podeConcluirTarefa(membro, tarefa({ temProjeto: false, projectOwnerId: null, creatorId: 7 }))).toBeTrue();
    });
  });
});
