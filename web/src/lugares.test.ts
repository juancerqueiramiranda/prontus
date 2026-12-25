import { expect, it } from 'vitest';
import type { Sala } from './dominio';
import { conferir, nomeDoAndar, numeroDoAndar, porLugar, salasDaFaixa, salasDaLista } from './lugares';

const faixa = { nome: 'Sala', bloco: 'Bloco A', andar: '1', ateAndar: '', de: '101', ate: '120' };
const nomes = (l: { nome: string }[]) => l.map((s) => s.nome);

it('cria a faixa de um andar', () => {
  const l = salasDaFaixa(faixa);
  expect(l).toHaveLength(20);
  expect(l[0]).toEqual({ tipo: 'SALA', nome: 'Sala 101', bloco: 'Bloco A', andar: '1º andar' });
  expect(l.at(-1)!.nome).toBe('Sala 120');
});
it('repete nos andares de cima acompanhando a centena', () => {
  const l = salasDaFaixa({ ...faixa, ateAndar: '4' });
  expect(l).toHaveLength(80);
  expect(l.at(-1)).toEqual({ tipo: 'SALA', nome: 'Sala 420', bloco: 'Bloco A', andar: '4º andar' });
  expect(nomes(salasDaFaixa({ ...faixa, andar: 'Térreo', ateAndar: '1º andar', de: '1', ate: '2' }))).toEqual(['Sala 1', 'Sala 2', 'Sala 101', 'Sala 102']);
  expect(salasDaFaixa({ ...faixa, andar: '10', ateAndar: '11', de: '1001', ate: '1001' }).map((s) => s.nome)).toEqual(['Sala 1001', 'Sala 1101']);
});
it('número que não segue o andar se repete em cada um, com os zeros da frente', () => {
  expect(salasDaFaixa({ ...faixa, andar: '2', ateAndar: '3', de: '01', ate: '02' }).map((s) => `${s.nome}, ${s.andar}`)).toEqual(['Sala 01, 2º andar', 'Sala 02, 2º andar', 'Sala 01, 3º andar', 'Sala 02, 3º andar']);
});
it('faixa invertida, vazia ou grande demais não cria nada', () => {
  for (const f of [{ de: '120', ate: '101' }, { de: '', ate: '9' }, { de: '1', ate: '1001' }, { de: 'a', ate: 'b' }]) expect(salasDaFaixa({ ...faixa, ...f })).toEqual([]);
});
it('lê o que vem da planilha, sem o título, e completa com o lugar escolhido', () => {
  expect(salasDaLista('Sala\tBloco\tAndar\r\nSala 1\tBloco B\t2\r\n\r\nAuditório\t\t\r\n', { bloco: 'Bloco A', andar: 'Térreo' })).toEqual([
    { tipo: 'SALA', nome: 'Sala 1', bloco: 'Bloco B', andar: '2º andar' }, { tipo: 'SALA', nome: 'Auditório', bloco: 'Bloco A', andar: 'Térreo' },
  ]);
  expect(nomes(salasDaLista('Biblioteca; Bloco C\nSala 2, fundos; Bloco C', { bloco: '', andar: '' }))).toEqual(['Biblioteca', 'Sala 2, fundos']);
});
it('lê os setores um por linha ou separados por vírgula, e com colunas quando vêm da planilha', () => {
  const vazio = { bloco: '', andar: '' };
  expect(nomes(salasDaLista('Financeiro, RH\nCompras,\n', vazio, 'SETOR'))).toEqual(['Financeiro', 'RH', 'Compras']);
  expect(salasDaLista('Setor\tBloco\tAndar\nVendas, Marketing\tMatriz\t2', vazio, 'SETOR')).toEqual([{ tipo: 'SETOR', nome: 'Vendas, Marketing', bloco: 'Matriz', andar: '2º andar' }]);
});
it('separa as que já existem e as repetidas, e a mesma sala em outro bloco é nova', () => {
  const existe: Sala = { id: 1, tipo: 'SALA', nome: 'sala 101', bloco: 'bloco a', andar: '1º andar', local: null, ativa: true, ronda: null };
  const novas = [...salasDaFaixa({ ...faixa, ate: '102' }), ...salasDaFaixa({ ...faixa, ate: '102' }), ...salasDaFaixa({ ...faixa, bloco: 'Bloco B', ate: '101' })];
  const r = conferir(novas, [existe]);
  expect(r.repetidas).toBe(3); expect(r.criar.map((s) => `${s.nome} ${s.bloco}`)).toEqual(['Sala 102 Bloco A', 'Sala 101 Bloco B']);
  expect(conferir(novas, [{ ...existe, ativa: false }]).criar).toHaveLength(3);
});
it('a ordem é a do prédio: bloco, andar e número, com quem não tem lugar no fim', () => {
  const s = (nome: string, bloco: string | null, andar: string | null) => ({ nome, bloco, andar });
  const g = porLugar([s('Pátio', null, null), s('Sala 10', 'Bloco A', '1º andar'), s('Sala 2', 'Bloco A', '1º andar'), s('Sala 1', 'Bloco A', '10º andar'), s('Sala 1', 'Bloco A', '2º andar'), s('Copa', 'Bloco A', 'Térreo'), s('Garagem', 'Bloco A', 'Subsolo'), s('Sala 1', 'Bloco B', null)]);
  expect(g.map((b) => [b.bloco, b.total])).toEqual([['Bloco A', 6], ['Bloco B', 1], [null, 1]]);
  expect(g[0]!.andares.map((a) => a.andar)).toEqual(['Subsolo', 'Térreo', '1º andar', '2º andar', '10º andar']);
  expect(nomes(g[0]!.andares[2]!.salas)).toEqual(['Sala 2', 'Sala 10']);
});
it('arruma o nome do andar', () => {
  expect(['1', '2o', '3º', ' 4  ANDAR ', 'Térreo', '1º subsolo', ''].map(nomeDoAndar)).toEqual(['1º andar', '2º andar', '3º andar', '4º andar', 'Térreo', '1º subsolo', '']);
  expect(['2º subsolo', 'Subsolo', 'Térreo', '3º andar', 'Mezanino'].map(numeroDoAndar)).toEqual([-2, -1, 0, 3, null]);
});
