import { useSyncExternalStore } from 'react';

// O endereço fica depois do #, assim funciona igual no site, no programa e no QR Code da sala.
export type Tela = 'fila' | 'salas' | 'ronda' | 'relatorios' | 'pessoas' | 'novo';
export interface Rota { tela: Tela; id: number | null }
const TELAS: Tela[] = ['fila', 'salas', 'ronda', 'relatorios', 'pessoas', 'novo'];

let texto = ''; let rota: Rota = { tela: 'fila', id: null };
function ler(): Rota {
  if (location.hash !== texto) {
    texto = location.hash;
    const [tela, id] = texto.replace(/^#/, '').split('-');
    rota = { tela: TELAS.includes(tela as Tela) ? (tela as Tela) : 'fila', id: id && /^\d+$/.test(id) ? Number(id) : null };
  }
  return rota;
}
export const useRota = () => useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, ler);
export const ir = (tela: Tela, id?: number | null) => { location.hash = `${tela}${id ? `-${id}` : ''}`; };
// No programa instalado o endereço é interno: o link e o QR Code precisam apontar para o site (VITE_SITE).
export const enderecoDe = (tela: Tela, id?: number) => `${import.meta.env.VITE_SITE ?? location.href.split('#')[0]}#${tela}${id ? `-${id}` : ''}`;
