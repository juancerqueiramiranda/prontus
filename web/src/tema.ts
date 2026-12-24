import { useSyncExternalStore } from 'react';

export type Tema = 'auto' | 'claro' | 'escuro';
const CHAVE = 'prontus-tema'; const ouvintes = new Set<() => void>();
let tema: Tema = 'auto';
try { const t = localStorage.getItem(CHAVE); if (t === 'claro' || t === 'escuro') tema = t; } catch { /* segue no automático */ }
const sistema = matchMedia('(prefers-color-scheme: dark)');
const raiz = document.documentElement;
// Quando o Prontus abre dentro de outra página, ela pode dizer o tema em data-theme.
const automatico = () => (raiz.dataset.theme ? raiz.dataset.theme === 'dark' : sistema.matches);
export function aplicarTema() { raiz.dataset.tema = tema === 'auto' ? (automatico() ? 'escuro' : 'claro') : tema; }
new MutationObserver(aplicarTema).observe(raiz, { attributeFilter: ['data-theme'] });
sistema.addEventListener('change', aplicarTema);
const mudar = (t: Tema) => { tema = t; try { localStorage.setItem(CHAVE, t); } catch { /* vale só agora */ } aplicarTema(); ouvintes.forEach((f) => f()); };
export const useTema = () => [useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => tema), mudar] as const;
