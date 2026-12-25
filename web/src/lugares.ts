// Salas e setores organizados por bloco e andar: a ordem, os grupos e as listas criadas de uma vez.
import { semAcento, type Sala, type TipoDeLugar } from './dominio';

export interface SalaNova { tipo: TipoDeLugar; nome: string; bloco: string; andar: string }
export const MAX_SALAS = 1000;
export const SEM_BLOCO = 'Sem bloco';

const limpo = (t: string | null | undefined) => (t ?? '').trim().replace(/\s+/g, ' ');
/** "1", "1o" e "1º" viram "1º andar". O resto fica como a pessoa escreveu. */
export const nomeDoAndar = (t: string) => limpo(t).replace(/^(\d+)\s*[ºo°ª]?(\s+andar)?$/i, '$1º andar');
export const localDe = (s: { bloco: string | null; andar: string | null }) => [s.bloco, s.andar].filter(Boolean).join(', ') || null;
/** Duas salas são a mesma quando nome, bloco e andar batem. A API usa a mesma regra. */
export const chaveDaSala = (s: { nome: string; bloco: string | null; andar: string | null }) => [s.nome, s.bloco, s.andar].map((t) => limpo(t).toLowerCase()).join('\n');

/** O número do andar: subsolo vem antes do térreo, que vale zero. Nulo quando não dá para saber. */
export function numeroDoAndar(andar: string | null): number | null {
  const t = semAcento(limpo(andar));
  if (t.includes('subsolo')) return -(Number(t.match(/\d+/)?.[0]) || 1);
  if (t.startsWith('terreo')) return 0;
  const n = t.match(/^\d+/); return n ? Number(n[0]) : null;
}

const { compare } = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });
// Quem não tem bloco ou andar vai para o fim.
const comVazioNoFim = (a: string | null, b: string | null) => (a && b ? compare(a, b) : Number(!a) - Number(!b));
export const compararAndares = (a: string | null, b: string | null) => {
  const x = numeroDoAndar(a) ?? 1e6; const y = numeroDoAndar(b) ?? 1e6;
  return x - y || comVazioNoFim(a, b);
};
export const ordemDasSalas = (a: Pick<Sala, 'nome' | 'bloco' | 'andar'>, b: Pick<Sala, 'nome' | 'bloco' | 'andar'>) =>
  comVazioNoFim(a.bloco, b.bloco) || compararAndares(a.andar, b.andar) || compare(a.nome, b.nome);

export interface Andar<T> { andar: string | null; salas: T[] }
export interface Bloco<T> { bloco: string | null; total: number; andares: Andar<T>[] }
/** Junta por bloco e andar, na ordem em que se anda pelo prédio. */
export function porLugar<T extends { nome: string; bloco: string | null; andar: string | null }>(salas: T[]): Bloco<T>[] {
  const blocos: Bloco<T>[] = [];
  const igual = (a: string | null, b: string | null) => limpo(a).toLowerCase() === limpo(b).toLowerCase();
  for (const s of [...salas].sort(ordemDasSalas)) {
    let b = blocos.at(-1); if (!b || !igual(b.bloco, s.bloco)) blocos.push(b = { bloco: s.bloco || null, total: 0, andares: [] });
    let a = b.andares.at(-1); if (!a || !igual(a.andar, s.andar)) b.andares.push(a = { andar: s.andar || null, salas: [] });
    a.salas.push(s); b.total += 1;
  }
  return blocos;
}

export interface Faixa { nome: string; bloco: string; andar: string; ateAndar: string; de: string; ate: string }
/**
 * "Sala", do 1º ao 4º andar, de 101 a 120: cria 101 a 120, 201 a 220, 301 a 320 e 401 a 420.
 * Quando o número não segue o andar (Sala 1 a 20 no 3º), os mesmos números se repetem em cada um.
 */
export function salasDaFaixa(f: Faixa): SalaNova[] {
  if (!/^\d+$/.test(f.de.trim()) || !/^\d+$/.test(f.ate.trim())) return [];
  const de = Number(f.de); const ate = Number(f.ate); const casas = f.de.trim().length;
  const andar = nomeDoAndar(f.andar); const primeiro = numeroDoAndar(andar); const ultimo = numeroDoAndar(nomeDoAndar(f.ateAndar));
  const andares = primeiro !== null && ultimo !== null && ultimo > primeiro ? ultimo - primeiro + 1 : 1;
  const segue = primeiro !== null && primeiro >= 0 && de >= primeiro * 100 && ate < (primeiro + 1) * 100;
  if (ate < de || (ate - de + 1) * andares > MAX_SALAS) return [];
  const novas: SalaNova[] = [];
  for (let i = 0; i < andares; i += 1) {
    const n = primeiro === null ? null : primeiro + i;
    const nomeAndar = i === 0 || n === null ? andar : n === 0 ? 'Térreo' : n < 0 ? `Subsolo ${-n}` : `${n}º andar`;
    for (let k = de; k <= ate; k += 1) novas.push({ tipo: 'SALA', nome: limpo(`${f.nome} ${String(segue ? k + i * 100 : k).padStart(casas, '0')}`), bloco: limpo(f.bloco), andar: nomeAndar });
  }
  return novas;
}

/**
 * Um lugar por linha: nome, bloco e andar, separados como vêm da planilha (tab), por ponto e vírgula ou por vírgula.
 * Nos setores a vírgula separa os nomes, porque é assim que se escreve: "Financeiro, RH, Compras".
 */
export function salasDaLista(texto: string, padrao: { bloco: string; andar: string }, tipo: TipoDeLugar = 'SALA'): SalaNova[] {
  const setor = tipo === 'SETOR';
  const linhas = texto.split(setor && !/[\t;]/.test(texto) ? /\r?\n|,/ : /\r?\n/).filter((l) => l.trim());
  const separador = (setor ? ['\t', ';'] : ['\t', ';', ',']).find((s) => linhas.some((l) => l.includes(s))) ?? '\t';
  const celulas = linhas.map((l) => l.split(separador).map((c) => limpo(c.replace(/^\s*"(.*)"\s*$/, '$1'))));
  // O título das colunas, quando vem junto, não é um lugar.
  if (celulas[0] && /^(salas?|setor|setores|departamentos?|nome|nome da sala|nome do setor|local|ambiente)$/.test(semAcento(celulas[0][0] ?? ''))) celulas.shift();
  return celulas.filter((c) => c[0]).map(([nome, bloco, andar]) => ({ tipo, nome: nome!, bloco: bloco || limpo(padrao.bloco), andar: nomeDoAndar(andar || padrao.andar) }));
}

/** Separa o que é novo do que já existe ou veio repetido na própria lista. */
export function conferir(novas: SalaNova[], existentes: Sala[]) {
  const vistas = new Set(existentes.filter((s) => s.ativa).map(chaveDaSala)); const criar: SalaNova[] = []; let repetidas = 0;
  for (const n of novas) { const c = chaveDaSala(n); if (vistas.has(c)) repetidas += 1; else { vistas.add(c); criar.push(n); } }
  return { criar, repetidas };
}

/** As palavras de cada tipo. Sem tipo, quando os dois aparecem juntos, é "lugar". */
export const palavras = (tipo: TipoDeLugar | null) => (tipo === 'SALA' ? { um: 'sala', varios: 'salas', o: 'a' } : tipo === 'SETOR' ? { um: 'setor', varios: 'setores', o: 'o' } : { um: 'lugar', varios: 'lugares', o: 'o' });
export const contar = (n: number, tipo: TipoDeLugar | null) => `${n} ${n === 1 ? palavras(tipo).um : palavras(tipo).varios}`;
export const parado = (tipo: TipoDeLugar) => (tipo === 'SALA' ? 'Sala parada' : 'Setor parado');
