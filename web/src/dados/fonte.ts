import type { Acao, Ajustes, Categoria, Chamado, ChamadoResumo, NovoChamado, Perfil, Pessoa, Prioridade, Sala, TipoDeLugar, Usuario } from '../dominio';
import type { SalaNova } from '../lugares';

export interface PessoaNova { nome: string; login: string; senha: string; perfil: Perfil }

/** De onde vêm os dados: a API de verdade ou a demonstração, que roda só no navegador. */
export interface Fonte {
  demonstracao: boolean;
  eu(): Promise<Usuario | null>;
  entrar(login: string, senha: string): Promise<Usuario>;
  /** Cria a própria conta, sempre como solicitante, e já entra. */
  cadastrar(p: Omit<PessoaNova, 'perfil'>): Promise<Usuario>;
  sair(): Promise<void>;
  /** Troca a própria senha e derruba as sessões dos outros aparelhos. */
  trocarSenha(atual: string, nova: string): Promise<void>;
  chamados(): Promise<ChamadoResumo[]>;
  chamado(id: number): Promise<Chamado>;
  abrir(novo: NovoChamado): Promise<ChamadoResumo>;
  agir(id: number, acao: Acao, versao: number, texto?: string): Promise<void>;
  /** O prazo é o dia combinado, e só vale com a prioridade normal. */
  priorizar(id: number, prioridade: Prioridade, prazo: string | null, versao: number): Promise<void>;
  /** Diz quem cuida do chamado. Só com o time de TI ligado. */
  designar(id: number, tecnicoId: number | null, versao: number): Promise<void>;
  comentar(id: number, texto: string, interno: boolean): Promise<void>;
  salas(): Promise<Sala[]>;
  /** Cria uma ou centenas. As que já existem no mesmo lugar são puladas. */
  criarSalas(novas: SalaNova[]): Promise<{ criadas: number; repetidas: number }>;
  /** Muda o lugar de várias, ou também o nome quando é uma só. */
  mudarSalas(ids: number[], para: { tipo: TipoDeLugar; nome?: string; bloco: string; andar: string }): Promise<void>;
  /** As que já tiveram chamado saem das telas, mas o histórico fica. */
  apagarSalas(ids: number[]): Promise<void>;
  registrarRonda(salaId: number, tudoCerto: boolean): Promise<void>;
  ajustes(): Promise<Ajustes>;
  mudarAjustes(a: Ajustes): Promise<void>;
  /** Quem é da TI e pode receber chamado. */
  equipe(): Promise<Pessoa[]>;
  categorias(): Promise<Categoria[]>;
  usuarios(): Promise<Usuario[]>;
  criarUsuario(p: PessoaNova): Promise<void>;
  mudarUsuario(id: number, mudanca: { perfil?: Perfil; ativo?: boolean }): Promise<void>;
  /** O admin dá uma senha provisória para quem esqueceu a sua. */
  redefinirSenha(id: number, nova: string): Promise<void>;
}

/** Erro com texto pronto para mostrar na tela. */
export class Aviso extends Error {}
