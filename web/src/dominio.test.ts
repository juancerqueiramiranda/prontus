import { describe, expect, it } from 'vitest';
import { acoesPossiveis, ordemDaFila, repeticoes, type Chamado, type Status, type Usuario } from './dominio';
import { quadrosDaGota } from './ui/Gota';

const marina: Usuario = { id: 1, nome: 'Marina Alves', login: 'marina', perfil: 'SOLICITANTE', ativo: true };
const teresa: Usuario = { ...marina, id: 5, nome: 'Teresa Lobo', login: 'teresa' };
const rafael: Usuario = { ...marina, id: 2, nome: 'Rafael Dias', login: 'rafael', perfil: 'TECNICO' };
const chamado = (status: Status, extra: Partial<Chamado> = {}): Chamado => ({
  id: 1, sala: { id: 1, tipo: 'SALA', nome: 'Sala 7', local: null }, categoria: { id: 2, nome: 'Projetor' }, solicitante: marina, tecnico: null, descricao: 'x', salaUtilizavel: true,
  prioridade: 'NORMAL', status, abertoEm: '2026-12-20T10:00:00Z', prontoEm: null, encerradoEm: null, versao: 0, comentarios: [], eventos: [], fotos: [], historicoSala: [], ...extra,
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
