import { describe, expect, it } from 'vitest';
import { novidades } from './avisos';
import { acoesPossiveis, daquiA, nomeDoDia, ordemDaFila, repeticoes, situacaoDe, type Chamado, type Status, type Usuario } from './dominio';
import { quadrosDaGota } from './ui/Gota';

const marina: Usuario = { id: 1, nome: 'Marina Alves', login: 'marina', perfil: 'SOLICITANTE', ativo: true };
const teresa: Usuario = { ...marina, id: 5, nome: 'Teresa Lobo', login: 'teresa' };
const rafael: Usuario = { ...marina, id: 2, nome: 'Rafael Dias', login: 'rafael', perfil: 'TECNICO' };
const chamado = (status: Status, extra: Partial<Chamado> = {}): Chamado => ({
  id: 1, sala: { id: 1, tipo: 'SALA', nome: 'Sala 7', local: null }, categoria: { id: 2, nome: 'Projetor' }, solicitante: marina, tecnico: null, descricao: 'x', salaUtilizavel: true,
  prioridade: 'NORMAL', prazo: null, status, abertoEm: '2026-12-20T10:00:00Z', prontoEm: null, encerradoEm: null, versao: 0, comentarios: [], eventos: [], fotos: [], historicoSala: [], ...extra,
});

describe('quem pode fazer o quê', () => {
  it('só a TI assume, e só quem pediu confirma', () => {
    expect(acoesPossiveis(chamado('ABERTO'), rafael)).toEqual(['ASSUMIR']);
    expect(acoesPossiveis(chamado('ABERTO'), marina)).toEqual(['CANCELAR']);
    expect(acoesPossiveis(chamado('PRONTO'), marina)).toEqual(['CONFIRMAR', 'REABRIR']);
    expect(acoesPossiveis(chamado('PRONTO'), rafael)).toEqual([]);
    expect(acoesPossiveis(chamado('PRONTO'), teresa)).toEqual([]);
  });
  it('chamado encerrado não muda mais', () => {
    for (const u of [marina, rafael, { ...rafael, perfil: 'ADMIN' as const }]) expect(acoesPossiveis(chamado('ENCERRADO'), u)).toEqual([]);
  });
});

it('a fila mostra urgentes primeiro e o mais antigo antes', () => {
  const l = [chamado('ABERTO', { id: 1 }), chamado('ABERTO', { id: 2, prioridade: 'URGENTE', abertoEm: '2026-12-24T10:00:00Z' }), chamado('ABERTO', { id: 3, abertoEm: '2026-12-19T10:00:00Z' })];
  expect(l.sort(ordemDaFila).map((c) => c.id)).toEqual([2, 3, 1]);
});

it('o dia marcado chega sozinho: adiado, para hoje e depois atrasado', () => {
  const c = { prioridade: 'NORMAL' as const, prazo: '2026-12-28' };
  expect(['2026-12-27', '2026-12-28', '2026-12-29'].map((hoje) => situacaoDe(c, hoje))).toEqual(['DEPOIS', 'HOJE', 'ATRASADO']);
  expect(situacaoDe({ prioridade: 'NORMAL', prazo: null })).toBe('DECIDIR');
  expect(daquiA(1, new Date(2026, 11, 31, 23, 50))).toBe('2027-01-01');
  expect(nomeDoDia('2026-12-26', new Date(2026, 11, 25, 9))).toBe('amanhã');
  expect(nomeDoDia('2026-12-28', new Date(2026, 11, 25, 9))).toBe('seg, 28 dez');
});

it('a fila segue a ordem de atender, e o que ninguém decidiu vem antes do adiado', () => {
  const l = [chamado('ABERTO', { id: 1, prioridade: 'BAIXA' }), chamado('ABERTO', { id: 2, prazo: daquiA(5) }), chamado('ABERTO', { id: 3 }), chamado('ABERTO', { id: 4, prazo: daquiA(0) }),
    chamado('ABERTO', { id: 5, prazo: daquiA(-1) }), chamado('ABERTO', { id: 6, prioridade: 'URGENTE' }), chamado('ABERTO', { id: 7, prazo: daquiA(2) })];
  expect(l.sort(ordemDaFila).map((c) => c.id)).toEqual([6, 5, 4, 3, 7, 2, 1]);
});

describe('o que vira aviso', () => {
  const textos = (antes: Chamado[], agora: Chamado[], quem: Usuario, meus?: Set<number>) => novidades(antes, agora, quem, meus).map((n) => n.texto);
  it('chamado novo avisa a TI, e não quem abriu', () => {
    expect(textos([], [chamado('ABERTO')], rafael)).toEqual(['Chamado novo: Sala 7, projetor']);
    expect(textos([], [chamado('ABERTO', { tecnico: rafael })], rafael)).toEqual(['Chamado novo para você: Sala 7, projetor']);
    expect(textos([], [chamado('ABERTO')], marina)).toEqual([]);
  });
  it('avisa quem recebeu o chamado, mas não quem assumiu sozinho', () => {
    expect(textos([chamado('ABERTO')], [chamado('ABERTO', { tecnico: rafael })], rafael)).toEqual(['Passaram para você: Sala 7, projetor']);
    expect(textos([chamado('ABERTO')], [chamado('EM_ANDAMENTO', { tecnico: rafael })], rafael)).toEqual([]);
    expect(textos([chamado('ABERTO')], [chamado('ABERTO', { tecnico: rafael })], rafael, new Set([1]))).toEqual([]);
  });
  it('quem pediu sabe quando começou, quando ficou pronto e quando chegou mensagem', () => {
    const fazendo = chamado('EM_ANDAMENTO', { tecnico: rafael });
    expect(textos([chamado('ABERTO')], [fazendo], marina)).toEqual(['Rafael está cuidando: Sala 7, projetor']);
    expect(textos([fazendo], [chamado('PRONTO', { tecnico: rafael, ultimaFala: 9 })], marina)).toEqual(['Ficou pronto: Sala 7, projetor. Confira e confirme.']);
    expect(textos([fazendo], [{ ...fazendo, ultimaFala: 9 }], marina)).toEqual(['Mensagem nova: Sala 7, projetor']);
    expect(textos([fazendo], [fazendo], marina)).toEqual([]);
  });
});

it('conta o defeito repetido sem somar outra categoria nem cancelados', () => {
  const v = (id: number, categoria: string, status: Status = 'ENCERRADO') => ({ id, categoria, status, abertoEm: '2026-12-01T10:00:00Z' });
  expect(repeticoes(chamado('ABERTO', { historicoSala: [v(2, 'Projetor'), v(3, 'Som'), v(4, 'Projetor', 'CANCELADO')] }))).toBe(2);
});

it('a cápsula estica no caminho, não sai da barra e termina no lugar', () => {
  const q = quadrosDaGota({ ini: 0, fim: 80 }, { ini: 240, fim: 320 }, { ini: 0, fim: 320 });
  expect(q.at(-1)).toEqual({ ini: 240, fim: 320 });
  expect(Math.max(...q.map((x) => x.fim - x.ini))).toBeGreaterThan(110);
  for (const x of q) { expect(x.ini).toBeGreaterThanOrEqual(0); expect(x.fim).toBeLessThanOrEqual(320); expect(x.fim - x.ini).toBeGreaterThanOrEqual(79.9); }
});
