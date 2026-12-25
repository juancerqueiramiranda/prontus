export type Perfil = 'SOLICITANTE' | 'TECNICO' | 'ADMIN';
export type Status = 'ABERTO' | 'EM_ANDAMENTO' | 'AGUARDANDO' | 'PRONTO' | 'ENCERRADO' | 'CANCELADO';
export type Prioridade = 'URGENTE' | 'NORMAL' | 'BAIXA';
export type Situacao = 'URGENTE' | 'ATRASADO' | 'HOJE' | 'DECIDIR' | 'DEPOIS' | 'ESPERA';
export type Acao = 'ASSUMIR' | 'AGUARDAR' | 'RETOMAR' | 'CONCLUIR' | 'CONFIRMAR' | 'REABRIR' | 'CANCELAR';

export interface Usuario { id: number; nome: string; login: string; perfil: Perfil; ativo: boolean }
export interface Pessoa { id: number; nome: string }
export type TipoDeLugar = 'SALA' | 'SETOR';
/** Um lugar que abre chamado: uma sala ou um setor. */
export interface Sala { id: number; tipo: TipoDeLugar; nome: string; bloco: string | null; andar: string | null; /** Bloco e andar juntos, para mostrar. */ local: string | null; ativa: boolean; ronda: Ronda | null }
export interface Ronda { em: string; por: string; tudoCerto: boolean }
/** Escolhas do admin que valem para todos. */
export interface Ajustes { /** Ligado, a TI designa quem cuida de cada chamado. */ timeDeTi: boolean }
export interface Categoria { id: number; nome: string }
export interface Comentario { id: number; autor: Pessoa; texto: string; interno: boolean; em: string }
export interface Evento { id: number; autor: Pessoa | null; campo: string; de: string | null; para: string | null; em: string }
export interface Vizinho { id: number; categoria: string; abertoEm: string; status: Status }

export interface ChamadoResumo {
  id: number;
  sala: { id: number; tipo: TipoDeLugar; nome: string; local: string | null };
  categoria: Categoria;
  solicitante: Pessoa;
  tecnico: Pessoa | null;
  descricao: string;
  salaUtilizavel: boolean;
  prioridade: Prioridade;
  /** O dia combinado para resolver, como 2026-12-28. Só a prioridade normal tem. */
  prazo: string | null;
  status: Status;
  abertoEm: string;
  prontoEm: string | null;
  encerradoEm: string | null;
  versao: number;
  /** A última fala de outra pessoa. Quando muda, chegou resposta. */
  ultimaFala?: number | null;
}
export interface Chamado extends ChamadoResumo {
  comentarios: Comentario[];
  eventos: Evento[];
  fotos: string[];
  /** Outros chamados da mesma sala nos últimos 90 dias. */
  historicoSala: Vizinho[];
}
export interface NovoChamado { salaId: number; categoriaId: number; descricao: string; salaUtilizavel: boolean; fotos: string[] }

export const NOME_STATUS: Record<Status, string> = {
  ABERTO: 'Aberto', EM_ANDAMENTO: 'Em andamento', AGUARDANDO: 'Aguardando',
  PRONTO: 'Pronto', ENCERRADO: 'Encerrado', CANCELADO: 'Cancelado',
};
export const NOME_PRIORIDADE: Record<Prioridade, string> = { URGENTE: 'Urgente', NORMAL: 'Normal', BAIXA: 'Baixa' };
export const NOME_PERFIL: Record<Perfil, string> = { SOLICITANTE: 'Solicitante', TECNICO: 'Técnico', ADMIN: 'Admin' };

export const ehDaTI = (u: Usuario) => u.perfil !== 'SOLICITANTE';
export const estaNaFila = (c: ChamadoResumo) => c.status === 'ABERTO' || c.status === 'EM_ANDAMENTO' || c.status === 'AGUARDANDO';

/** O que esta pessoa pode fazer com este chamado agora. A API confere as mesmas regras. */
export function acoesPossiveis(c: ChamadoResumo, u: Usuario): Acao[] {
  const acoes: Acao[] = [];
  const dono = c.solicitante.id === u.id;
  if (ehDaTI(u)) {
    if (c.status === 'ABERTO') acoes.push('ASSUMIR');
    if (c.status === 'EM_ANDAMENTO') acoes.push('CONCLUIR', 'AGUARDAR');
    if (c.status === 'AGUARDANDO') acoes.push('RETOMAR', 'CONCLUIR');
  }
  if (c.status === 'PRONTO' && (dono || u.perfil === 'ADMIN')) acoes.push('CONFIRMAR', 'REABRIR');
  if (c.status === 'ABERTO' && (dono || u.perfil === 'ADMIN')) acoes.push('CANCELAR');
  return acoes;
}

export const DESTINO: Record<Acao, Status> = {
  ASSUMIR: 'EM_ANDAMENTO', AGUARDAR: 'AGUARDANDO', RETOMAR: 'EM_ANDAMENTO',
  CONCLUIR: 'PRONTO', CONFIRMAR: 'ENCERRADO', REABRIR: 'EM_ANDAMENTO', CANCELAR: 'CANCELADO',
};

const doisDigitos = (n: number) => String(n).padStart(2, '0');
/** O dia no calendário de quem está usando, como 2026-12-28. */
export const diaDe = (d: Date) => `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
export const daquiA = (dias: number, agora = new Date()) => diaDe(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + dias));

/** Em que pé está a prioridade hoje. O dia marcado chega sozinho: amanhã vira hoje, e hoje vira atrasado. */
export function situacaoDe(c: Pick<ChamadoResumo, 'prioridade' | 'prazo'>, hoje = daquiA(0)): Situacao {
  if (c.prioridade === 'URGENTE') return 'URGENTE';
  if (c.prioridade === 'BAIXA') return 'ESPERA';
  if (!c.prazo) return 'DECIDIR';
  return c.prazo < hoje ? 'ATRASADO' : c.prazo === hoje ? 'HOJE' : 'DEPOIS';
}
/** Na ordem em que a TI atende. O que ninguém decidiu fica antes do que já foi adiado. */
export const SITUACOES: { valor: Situacao; grupo: string }[] = [
  { valor: 'URGENTE', grupo: 'Urgentes' }, { valor: 'ATRASADO', grupo: 'Atrasados' }, { valor: 'HOJE', grupo: 'Para hoje' },
  { valor: 'DECIDIR', grupo: 'Sem prioridade definida' }, { valor: 'DEPOIS', grupo: 'Próximos dias' }, { valor: 'ESPERA', grupo: 'Podem esperar' },
];
const PESO = Object.fromEntries(SITUACOES.map((s, i) => [s.valor, i])) as Record<Situacao, number>;
/** Dentro de cada grupo, o prazo mais perto antes e, no mesmo dia, o chamado mais antigo. */
export const ordemDaFila = (a: ChamadoResumo, b: ChamadoResumo) =>
  PESO[situacaoDe(a)] - PESO[situacaoDe(b)] || (a.prazo ?? '').localeCompare(b.prazo ?? '') || a.abertoEm.localeCompare(b.abertoEm);

const DIA = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
/** O dia para ler: hoje, amanhã, ontem ou "seg, 28 dez" */
export function nomeDoDia(dia: string, agora = new Date()): string {
  const perto = { [daquiA(-1, agora)]: 'ontem', [daquiA(0, agora)]: 'hoje', [daquiA(1, agora)]: 'amanhã' }[dia];
  return perto ?? DIA.format(new Date(`${dia}T12:00:00`)).replace(/\./g, '').replace(' de ', ' ');
}

export const LIMITE_REPETIDO = 3;
/** Quantos chamados da mesma categoria a sala teve em 90 dias, contando este. */
export const repeticoes = (c: Chamado) =>
  1 + c.historicoSala.filter((v) => v.categoria === c.categoria.nome && v.status !== 'CANCELADO').length;

export function haQuanto(iso: string, agora = Date.now()): string {
  const min = Math.max(0, Math.round((agora - Date.parse(iso)) / 60000));
  if (min < 1) return 'agora';
  if (min < 60) return `${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? '1 dia' : `${d} dias`;
}
const DATA = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const dataHora = (iso: string) => DATA.format(new Date(iso)).replace('.', '');
export const iniciais = (nome: string) => {
  const p = nome.trim().split(/\s+/);
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1]![0] : '')).toUpperCase();
};
export const primeiroNome = (nome: string) => nome.split(' ')[0]!;
export const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
