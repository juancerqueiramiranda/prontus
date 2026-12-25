import {
  DESTINO, NOME_PRIORIDADE, NOME_STATUS, acoesPossiveis, daquiA, ehDaTI, estaNaFila, primeiroNome,
  type Ajustes, type Categoria, type Chamado, type ChamadoResumo, type Evento, type Prioridade, type Sala, type Status, type Usuario,
} from '../dominio';
import { chaveDaSala, conferir, localDe } from '../lugares';
import { Aviso, type Fonte } from './fonte';

// Demonstração: as mesmas regras da API, com os dados guardados só neste navegador.
type Guardado = Omit<Chamado, 'historicoSala'>;
interface Banco { usuarios: Usuario[]; salas: Sala[]; categorias: Categoria[]; chamados: Guardado[]; ajustes: Ajustes; sessao: number | null; seq: number }

const CHAVE = 'prontus-demo-3';
const MIN = 60_000; const H = 60 * MIN; const D = 24 * H;

function semear(): Banco {
  const agora = Date.now();
  const ha = (ms: number) => new Date(agora - ms).toISOString();
  const nomes: [string, string, Usuario['perfil']][] = [
    ['Marina Alves', 'marina', 'SOLICITANTE'], ['Rafael Dias', 'rafael', 'TECNICO'], ['Helena Prado', 'helena', 'ADMIN'],
    ['Caio Menezes', 'caio', 'TECNICO'], ['Teresa Lobo', 'teresa', 'SOLICITANTE'],
  ];
  const usuarios = nomes.map(([nome, login, perfil], i) => ({ id: i + 1, nome, login, perfil, ativo: true }));
  const categorias = ['Ar-condicionado', 'Projetor', 'Rede e internet', 'Computador', 'Impressora', 'Som', 'Iluminação', 'Móveis', 'Outro']
    .map((nome, i) => ({ id: i + 1, nome }));
  const salas: Sala[] = ([
    ['Sala 3', 'Bloco A', 3 * H], ['Sala 7', 'Bloco A', 27 * H], ['Sala 12', 'Bloco B', 26 * H], ['Laboratório 2', 'Bloco B', 2 * H],
    ['Auditório', 'Bloco C', 4 * D], ['Recepção', 'Bloco C', 3 * H], ['Biblioteca', 'Bloco C', 6 * D], ['Coordenação', 'Bloco C', null],
  ] as [string, string, number | null][]).map(([nome, bloco, t], i) => ({
    id: i + 1, tipo: ['Recepção', 'Coordenação'].includes(nome) ? 'SETOR' as const : 'SALA' as const, nome, bloco, andar: 'Térreo', local: `${bloco}, Térreo`, ativa: true, ronda: t === null ? null : { em: ha(t), por: 'Rafael Dias', tudoCerto: ![2, 4].includes(i) },
  }));
  const p = (id: number) => { const u = usuarios[id - 1]!; return { id: u.id, nome: u.nome }; };
  let ev = 1; let co = 1;

  type Semente = {
    id: number; sala: number; cat: number; de: number; tec?: number; desc: string; usa: boolean; pri: Prioridade; /** Daqui a quantos dias. */ prazo?: number; st: Status; t: number;
    conversa?: [number, number, string, boolean?][];
  };
  const montar = (s: Semente): Guardado => {
    const abertoEm = ha(s.t);
    const eventos: Evento[] = [{ id: ev++, autor: p(s.de), campo: 'status', de: null, para: 'Aberto', em: abertoEm }];
    const passo = (para: Status, fracao: number, autor: number) => eventos.push({ id: ev++, autor: p(autor), campo: 'status', de: null, para: NOME_STATUS[para], em: ha(s.t * fracao) });
    // Aberto e já com técnico é o que foi designado e ainda não começou.
    if (s.tec && s.st === 'ABERTO') eventos.push({ id: ev++, autor: p(3), campo: 'tecnico', de: null, para: p(s.tec).nome, em: ha(s.t * 0.9) });
    if (s.tec && s.st !== 'ABERTO') passo('EM_ANDAMENTO', 0.95, s.tec);
    if (s.st === 'AGUARDANDO') passo('AGUARDANDO', 0.5, s.tec!);
    const feito = s.st === 'PRONTO' || s.st === 'ENCERRADO';
    if (feito) passo('PRONTO', s.st === 'PRONTO' ? 0.2 : 0.97, s.tec!);
    if (s.st === 'ENCERRADO') passo('ENCERRADO', 0.96, s.de);
    const sala = salas[s.sala - 1]!;
    return {
      id: s.id, sala: { id: sala.id, tipo: sala.tipo, nome: sala.nome, local: sala.local }, categoria: categorias[s.cat - 1]!, solicitante: p(s.de), tecnico: s.tec ? p(s.tec) : null,
      descricao: s.desc, salaUtilizavel: s.usa, prioridade: s.pri, prazo: s.prazo === undefined ? null : daquiA(s.prazo), status: s.st, abertoEm, ultimaFala: null,
      prontoEm: feito ? ha(s.t * (s.st === 'PRONTO' ? 0.2 : 0.97)) : null, encerradoEm: s.st === 'ENCERRADO' ? ha(s.t * 0.96) : null, versao: 0,
      comentarios: (s.conversa ?? []).map(([autor, t, texto, interno]) => ({ id: co++, autor: p(autor), texto, interno: !!interno, em: ha(t) })),
      eventos, fotos: [],
    };
  };

  const chamados = ([
    { id: 147, sala: 3, cat: 1, de: 1, desc: 'Não liga desde cedo. A luz do aparelho pisca três vezes e apaga. A turma das 14h são 40 pessoas.', usa: false, pri: 'URGENTE', st: 'ABERTO', t: 40 * MIN },
    { id: 145, sala: 4, cat: 3, de: 5, tec: 2, desc: 'Nenhum computador do laboratório conecta. O Wi-Fi aparece, mas não abre nada.', usa: false, pri: 'URGENTE', st: 'EM_ANDAMENTO', t: 2 * H,
      conversa: [[2, 95 * MIN, 'Estou indo aí ver.'], [2, 70 * MIN, 'O switch do rack está sem energia. Testei outra tomada e voltou metade das portas.', true], [5, 50 * MIN, 'Aqui já voltaram uns 10 computadores.']] },
    { id: 136, sala: 5, cat: 6, de: 5, tec: 4, desc: 'Chiado na caixa da esquerda quando o microfone está ligado.', usa: true, pri: 'NORMAL', prazo: 3, st: 'AGUARDANDO', t: 3 * D,
      conversa: [[4, 2 * D, 'O cabo está com mau contato. Pedi um novo, chega na segunda.']] },
    { id: 139, sala: 2, cat: 2, de: 1, tec: 2, desc: 'A imagem sai amarelada desde a semana passada. Já troquei o cabo e continua igual. Dá para dar aula, mas os slides com foto ficam ruins.', usa: true, pri: 'NORMAL', prazo: 0, st: 'EM_ANDAMENTO', t: 27 * H,
      conversa: [[2, 25 * H, 'Vou levar uma lâmpada reserva para testar.'], [1, 24 * H, 'Obrigada! A sala fica livre depois das 17h.']] },
    { id: 141, sala: 6, cat: 5, de: 5, desc: 'Puxa duas folhas de vez e trava. Acontece mais com papel reciclado.', usa: true, pri: 'NORMAL', st: 'ABERTO', t: 22 * H },
    { id: 138, sala: 8, cat: 3, de: 5, tec: 4, desc: 'O telefone da mesa 2 está sem linha desde segunda.', usa: true, pri: 'NORMAL', prazo: -1, st: 'ABERTO', t: 2 * D },
    { id: 143, sala: 1, cat: 4, de: 1, desc: 'O teclado do computador do professor está sem a tecla E.', usa: true, pri: 'BAIXA', st: 'ABERTO', t: 5 * H },
    { id: 142, sala: 7, cat: 7, de: 1, tec: 4, desc: 'Duas lâmpadas queimadas perto das mesas de estudo.', usa: true, pri: 'NORMAL', st: 'PRONTO', t: 20 * H, conversa: [[4, 4 * H, 'Troquei as duas lâmpadas e limpei a luminária.']] },
    { id: 131, sala: 2, cat: 2, de: 5, tec: 2, desc: 'Projetor desligando sozinho no meio da aula.', usa: false, pri: 'URGENTE', st: 'ENCERRADO', t: 19 * D },
    { id: 118, sala: 2, cat: 2, de: 1, tec: 2, desc: 'Imagem tremendo.', usa: true, pri: 'NORMAL', st: 'ENCERRADO', t: 47 * D },
    { id: 109, sala: 2, cat: 1, de: 1, tec: 4, desc: 'Ar pingando em cima da primeira fila.', usa: true, pri: 'NORMAL', st: 'ENCERRADO', t: 66 * D },
    { id: 128, sala: 3, cat: 1, de: 5, tec: 4, desc: 'Ar gelando pouco.', usa: true, pri: 'NORMAL', st: 'ENCERRADO', t: 24 * D },
    { id: 133, sala: 4, cat: 4, de: 5, tec: 2, desc: 'Computador 8 não liga.', usa: true, pri: 'NORMAL', st: 'ENCERRADO', t: 14 * D },
    { id: 125, sala: 4, cat: 3, de: 5, tec: 2, desc: 'Internet caindo toda hora.', usa: false, pri: 'URGENTE', st: 'ENCERRADO', t: 31 * D },
    { id: 121, sala: 6, cat: 5, de: 5, tec: 4, desc: 'Impressão com listras.', usa: true, pri: 'BAIXA', st: 'ENCERRADO', t: 40 * D },
    { id: 113, sala: 5, cat: 7, de: 1, tec: 4, desc: 'Refletor do palco apagado.', usa: true, pri: 'NORMAL', st: 'ENCERRADO', t: 58 * D },
    { id: 104, sala: 1, cat: 8, de: 1, tec: 4, desc: 'Porta do armário solta.', usa: true, pri: 'BAIXA', st: 'ENCERRADO', t: 74 * D },
  ] satisfies Semente[]).map(montar);
  return { usuarios, salas, categorias, chamados, ajustes: { timeDeTi: true }, sessao: null, seq: 5000 };
}

let banco: Banco;
try { banco = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') ?? semear(); } catch { banco = semear(); }
const gravar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(banco)); } catch { /* sem espaço ou bloqueado: segue só na memória */ } };
const copia = <T,>(v: T): T => structuredClone(v);
const depois = <T,>(fn: () => T): Promise<T> => new Promise((ok, erro) => setTimeout(() => { try { ok(copia(fn())); } catch (e) { erro(e); } }, 140));

const eu = () => { const u = banco.usuarios.find((x) => x.id === banco.sessao); if (!u) throw new Aviso('Entre de novo para continuar.'); return u; };
const achar = (id: number) => {
  const c = banco.chamados.find((x) => x.id === id); const u = eu();
  if (!c || (!ehDaTI(u) && c.solicitante.id !== u.id)) throw new Aviso('Este chamado não existe ou não é seu.');
  return c;
};
const pessoa = (u: Usuario) => ({ id: u.id, nome: u.nome });
const anotar = (c: Guardado, campo: string, de: string | null, para: string | null) =>
  c.eventos.push({ id: banco.seq++, autor: pessoa(eu()), campo, de, para, em: new Date().toISOString() });
const conferirVersao = (c: Guardado, versao: number) => { if (c.versao !== versao) throw new Aviso('Alguém mexeu neste chamado agora. Confira como ficou e tente de novo.'); };
const resumir = ({ comentarios: _c, eventos: _e, fotos: _f, ...r }: Guardado): ChamadoResumo => r;

export function recomecarDemo() { const s = banco.sessao; banco = semear(); banco.sessao = s; gravar(); }

export const fonteDemo: Fonte = {
  demonstracao: true,
  eu: () => depois(() => banco.usuarios.find((u) => u.id === banco.sessao) ?? null),
  entrar: (login) => depois(() => {
    const u = banco.usuarios.find((x) => x.login === login.trim().toLowerCase() && x.ativo);
    if (!u) throw new Aviso('Usuário ou senha não conferem.');
    banco.sessao = u.id; gravar(); return u;
  }),
  cadastrar: (n) => depois(() => {
    const login = n.login.trim().toLowerCase();
    if (banco.usuarios.some((u) => u.login === login)) throw new Aviso(`O usuário ${login} já existe. Escolha outro.`);
    const u: Usuario = { id: banco.seq++, nome: n.nome.trim(), login, perfil: 'SOLICITANTE', ativo: true };
    banco.usuarios.push(u); banco.sessao = u.id; gravar(); return u;
  }),
  sair: () => depois(() => { banco.sessao = null; gravar(); }),
  redefinirSenha: () => depois(() => { throw new Aviso('Na demonstração não há senha para redefinir.'); }),
  trocarSenha: () => depois(() => { throw new Aviso('Na demonstração não há senha para trocar.'); }),
  chamados: () => depois(() => {
    const u = eu(); const deOutros = (c: Guardado) => c.comentarios.filter((x) => x.autor.id !== u.id && (ehDaTI(u) || !x.interno)).at(-1)?.id ?? null;
    return banco.chamados.filter((c) => ehDaTI(u) || c.solicitante.id === u.id).map((c) => ({ ...resumir(c), ultimaFala: deOutros(c) }));
  }),
  chamado: (id) => depois(() => {
    const c = achar(id); const ti = ehDaTI(eu()); const corte = Date.now() - 90 * D;
    return {
      ...c, comentarios: c.comentarios.filter((x) => ti || !x.interno),
      historicoSala: ti ? banco.chamados.filter((x) => x.sala.id === c.sala.id && x.id !== c.id && Date.parse(x.abertoEm) > corte)
        .map((x) => ({ id: x.id, categoria: x.categoria.nome, abertoEm: x.abertoEm, status: x.status })) : [],
    };
  }),
  abrir: (n) => depois(() => {
    const u = eu(); const sala = banco.salas.find((s) => s.id === n.salaId)!; const agora = new Date().toISOString();
    const c: Guardado = {
      id: Math.max(...banco.chamados.map((x) => x.id)) + 1, sala: { id: sala.id, tipo: sala.tipo, nome: sala.nome, local: sala.local },
      categoria: banco.categorias.find((x) => x.id === n.categoriaId)!, solicitante: pessoa(u), tecnico: null, descricao: n.descricao.trim(),
      salaUtilizavel: n.salaUtilizavel, prioridade: n.salaUtilizavel ? 'NORMAL' : 'URGENTE', prazo: null, ultimaFala: null, status: 'ABERTO', abertoEm: agora, prontoEm: null,
      encerradoEm: null, versao: 0, comentarios: [], eventos: [], fotos: n.fotos,
    };
    anotar(c, 'status', null, 'Aberto'); banco.chamados.push(c); gravar(); return resumir(c);
  }),
  agir: (id, acao, versao, texto) => depois(() => {
    const c = achar(id); const u = eu(); conferirVersao(c, versao);
    if (!acoesPossiveis(c, u).includes(acao)) throw new Aviso('Esta ação não vale mais para este chamado.');
    const de = c.status; c.status = DESTINO[acao];
    if (acao === 'ASSUMIR' || (acao === 'CONCLUIR' && !c.tecnico)) c.tecnico = pessoa(u);
    c.prontoEm = acao === 'CONCLUIR' ? new Date().toISOString() : acao === 'REABRIR' ? null : c.prontoEm;
    if (acao === 'CONFIRMAR' || acao === 'CANCELAR') c.encerradoEm = new Date().toISOString();
    c.versao += 1; anotar(c, 'status', NOME_STATUS[de], NOME_STATUS[c.status]);
    if (texto?.trim()) c.comentarios.push({ id: banco.seq++, autor: pessoa(u), texto: texto.trim(), interno: false, em: new Date(Date.now() + 1).toISOString() });
    gravar();
  }),
  priorizar: (id, prioridade, prazo, versao) => depois(() => {
    const c = achar(id); conferirVersao(c, versao); if (c.prioridade === prioridade && c.prazo === prazo) return;
    if (prazo && (prazo < daquiA(0) || prazo > daquiA(365))) throw new Aviso('Escolha um dia de hoje até daqui a um ano.');
    if (prazo) anotar(c, 'prazo', c.prazo, prazo); else anotar(c, 'prioridade', NOME_PRIORIDADE[c.prioridade], NOME_PRIORIDADE[prioridade]);
    c.prioridade = prioridade; c.prazo = prazo; c.versao += 1; gravar();
  }),
  designar: (id, tecnicoId, versao) => depois(() => {
    const c = achar(id); conferirVersao(c, versao); const novo = banco.usuarios.find((u) => u.id === tecnicoId && u.ativo && ehDaTI(u)) ?? null;
    if (!banco.ajustes.timeDeTi) throw new Aviso('O time de TI está desligado. O admin liga em Pessoas.');
    if (!estaNaFila(c) || (!novo && c.status !== 'ABERTO')) throw new Aviso('Esta ação não vale mais para este chamado.');
    if (c.tecnico?.id === novo?.id) return;
    anotar(c, 'tecnico', c.tecnico?.nome ?? null, novo?.nome ?? null); c.tecnico = novo && pessoa(novo); c.versao += 1; gravar();
  }),
  comentar: (id, texto, interno) => depois(() => {
    const c = achar(id); const u = eu();
    c.comentarios.push({ id: banco.seq++, autor: pessoa(u), texto: texto.trim(), interno: interno && ehDaTI(u), em: new Date().toISOString() }); gravar();
  }),
  salas: () => depois(() => banco.salas),
  criarSalas: (novas) => depois(() => {
    const { criar, repetidas } = conferir(novas, banco.salas);
    for (const n of criar) { const lugar = { bloco: n.bloco || null, andar: n.andar || null }; banco.salas.push({ id: banco.seq++, tipo: n.tipo, nome: n.nome, ...lugar, local: localDe(lugar), ativa: true, ronda: null }); }
    gravar(); return { criadas: criar.length, repetidas };
  }),
  mudarSalas: (ids, para) => depois(() => {
    const lugar = { bloco: para.bloco || null, andar: para.andar || null }; const mudam = new Set(ids);
    const depoisDe = banco.salas.filter((s) => s.ativa).map((s) => (mudam.has(s.id) ? { ...s, ...lugar, tipo: para.tipo, nome: para.nome ?? s.nome, local: localDe(lugar) } : s));
    if (new Set(depoisDe.map(chaveDaSala)).size < depoisDe.length) throw new Aviso('Esse nome já existe nesse bloco e andar.');
    banco.salas = [...depoisDe, ...banco.salas.filter((s) => !s.ativa)];
    for (const c of banco.chamados) { const s = mudam.has(c.sala.id) && depoisDe.find((x) => x.id === c.sala.id); if (s) c.sala = { id: s.id, tipo: s.tipo, nome: s.nome, local: s.local }; }
    gravar();
  }),
  apagarSalas: (ids) => depois(() => {
    const ocupada = banco.chamados.find((c) => ids.includes(c.sala.id) && estaNaFila(c));
    if (ocupada) throw new Aviso(`${ocupada.sala.nome} tem chamado em aberto. Resolva antes de apagar.`);
    for (const s of banco.salas) if (ids.includes(s.id)) s.ativa = false;
    gravar();
  }),
  registrarRonda: (id, tudoCerto) => depois(() => { banco.salas.find((s) => s.id === id)!.ronda = { em: new Date().toISOString(), por: eu().nome, tudoCerto }; gravar(); }),
  ajustes: () => depois(() => banco.ajustes),
  mudarAjustes: (a) => depois(() => { banco.ajustes = a; gravar(); }),
  equipe: () => depois(() => banco.usuarios.filter((u) => u.ativo && ehDaTI(u)).map(pessoa).sort((a, b) => a.nome.localeCompare(b.nome))),
  categorias: () => depois(() => banco.categorias),
  usuarios: () => depois(() => banco.usuarios),
  criarUsuario: (n) => depois(() => {
    const login = n.login.trim().toLowerCase();
    if (banco.usuarios.some((u) => u.login === login)) throw new Aviso(`O usuário ${login} já existe.`);
    banco.usuarios.push({ id: banco.seq++, nome: n.nome.trim(), login, perfil: n.perfil, ativo: true }); gravar();
  }),
  mudarUsuario: (id, m) => depois(() => {
    const u = banco.usuarios.find((x) => x.id === id)!;
    if (u.id === banco.sessao) throw new Aviso(`${primeiroNome(u.nome)}, você não pode mudar o próprio acesso.`);
    Object.assign(u, m); gravar();
  }),
};
