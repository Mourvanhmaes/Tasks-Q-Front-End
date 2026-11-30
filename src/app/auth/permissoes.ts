import { UsuarioLogado } from './auth.service';


export interface VinculosTarefa {
  creatorId: number | null;
  assigneeId: number | null;

  projectOwnerId: number | null;
  temProjeto: boolean;
}

type Usuario = UsuarioLogado | null | undefined;

function ehAdmin(usuario: Usuario): boolean {
  return usuario?.perfil === 'ADMIN';
}

function ehProprio(usuario: Usuario, id: number | null | undefined): boolean {
  return !!usuario && id != null && usuario.id === id;
}

export function podeGerenciarProjeto(usuario: Usuario, ownerId: number | null | undefined): boolean {
  return ehAdmin(usuario) || ehProprio(usuario, ownerId);
}


export function podeAlterarTarefa(usuario: Usuario, tarefa: VinculosTarefa): boolean {
  return ehAdmin(usuario)
    || ehProprio(usuario, tarefa.creatorId)
    || ehProprio(usuario, tarefa.projectOwnerId);
}


export function podeIniciarTarefa(usuario: Usuario, tarefa: VinculosTarefa): boolean {
  return podeAlterarTarefa(usuario, tarefa) || ehProprio(usuario, tarefa.assigneeId);
}


export function podeConcluirTarefa(usuario: Usuario, tarefa: VinculosTarefa): boolean {
  if (ehAdmin(usuario) || ehProprio(usuario, tarefa.assigneeId)) {
    return true;
  }
  return tarefa.temProjeto
    ? ehProprio(usuario, tarefa.projectOwnerId)
    : ehProprio(usuario, tarefa.creatorId);
}
