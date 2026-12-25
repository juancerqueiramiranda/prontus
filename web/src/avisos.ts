import { useEffect, useRef, useSyncExternalStore } from 'react';
import { ehDaTI, estaNaFila, primeiroNome, type ChamadoResumo, type Usuario } from './dominio';
import { ir } from './rota';
import { tocarCampainha } from './som';
import { avisar } from './ui/basicos';

export interface Novidade { id: number; texto: string }

/** O que mudou entre duas olhadas na lista e interessa a esta pessoa. O que ela mesma fez não vira aviso. */
export function novidades(antes: ChamadoResumo[], agora: ChamadoResumo[], eu: Usuario, fuiEu: ReadonlySet<number> = new Set()): Novidade[] {
  const era = new Map(antes.map((c) => [c.id, c])); const lista: Novidade[] = [];
  for (const c of agora) {
    const a = era.get(c.id); const onde = `${c.sala.nome}, ${c.categoria.nome.toLowerCase()}`; const meu = c.solicitante.id === eu.id; const comigo = c.tecnico?.id === eu.id;
    const texto = (() => {
      if (!a) return meu || !ehDaTI(eu) || c.status !== 'ABERTO' ? null : comigo ? `Chamado novo para você: ${onde}` : `Chamado novo: ${onde}`;
      if (fuiEu.has(c.id)) return null;
      // Quem assume também passa a ser o técnico, mas aí foi a própria pessoa que apertou o botão.
      if (comigo && a.tecnico?.id !== eu.id && !(a.status === 'ABERTO' && c.status === 'EM_ANDAMENTO')) return `Passaram para você: ${onde}`;
      if (comigo && a.status === 'PRONTO' && c.status === 'EM_ANDAMENTO') return `Ainda não ficou bom: ${onde}`;
      if (meu && !comigo && a.status !== c.status) {
        if (c.status === 'PRONTO') return `Ficou pronto: ${onde}. Confira e confirme.`;
        if (c.status === 'AGUARDANDO') return `Seu chamado está aguardando: ${onde}`;
        if (c.status === 'EM_ANDAMENTO' && a.status !== 'PRONTO') return `${c.tecnico ? primeiroNome(c.tecnico.nome) : 'A TI'} está cuidando: ${onde}`;
      }
      if ((meu || comigo) && (c.ultimaFala ?? 0) > (a.ultimaFala ?? 0) && (estaNaFila(c) || c.status === 'PRONTO')) return `Mensagem nova: ${onde}`;
      return null;
    })();
    if (texto) lista.push({ id: c.id, texto });
  }
  return lista;
}

// ---- Avisos do navegador: aparecem mesmo com a aba escondida, e só para quem ligou neste aparelho. ----
const CHAVE = 'prontus-avisos'; const ouvintes = new Set<() => void>();
export const podeAvisar = () => typeof Notification !== 'undefined' && window.isSecureContext;
const ligados = () => { try { return podeAvisar() && Notification.permission === 'granted' && localStorage.getItem(CHAVE) === 'sim'; } catch { return false; } };
export const useAvisosLigados = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, ligados);
export async function mudarAvisos(ligar: boolean) {
  if (ligar && (await Notification.requestPermission()) !== 'granted') { avisar('O navegador está bloqueando os avisos. Libere no cadeado ao lado do endereço.', 'ruim'); return; }
  try { localStorage.setItem(CHAVE, ligar ? 'sim' : 'nao'); } catch { /* fica só nesta visita */ }
  ouvintes.forEach((f) => f());
}

const minhas = new Set<number>();
/** Marca que a próxima mudança deste chamado saiu daqui, para a pessoa não receber aviso do que ela mesma fez. */
export const fuiEu = (id: number) => { minhas.add(id); };

/** Toca a campainha e mostra o recado quando chega algo novo. */
export function useNovidades(eu: Usuario, chamados: ChamadoResumo[] | undefined) {
  const antes = useRef<ChamadoResumo[] | null>(null);
  useEffect(() => {
    if (!chamados) return;
    const novas = antes.current ? novidades(antes.current, chamados, eu, minhas) : [];
    for (const c of chamados) if (antes.current?.find((a) => a.id === c.id)?.versao !== c.versao) minhas.delete(c.id);
    antes.current = chamados;
    if (!novas.length) return;
    tocarCampainha();
    // Muitas de uma vez, como ao voltar de uma queda de internet, viram um recado só.
    if (novas.length > 3) avisar(`${novas.length} novidades nos chamados`, 'aviso', () => ir('fila'));
    else for (const n of novas) avisar(n.texto, 'aviso', () => ir('fila', n.id));
    if (!document.hidden || !ligados()) return;
    const n = novas[0]!; const texto = novas.length > 1 ? `${novas.length} novidades nos chamados` : n.texto;
    try { const caixa = new Notification('Prontus', { body: texto, tag: 'prontus' }); caixa.onclick = () => { window.focus(); ir('fila', novas.length > 1 ? null : n.id); caixa.close(); }; } catch { /* alguns celulares não deixam o site avisar assim */ }
  }, [chamados, eu]);
}
