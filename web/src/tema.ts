import { useSyncExternalStore } from 'react';

export type Tema = 'auto' | 'claro' | 'escuro';
const CHAVE = 'prontus-tema'; const ouvintes = new Set<() => void>();
let tema: Tema = 'auto';
try { const t = localStorage.getItem(CHAVE); if (t === 'claro' || t === 'escuro') tema = t; } catch { /* segue no automático */ }
const sistema = matchMedia('(prefers-color-scheme: dark)');
export function aplicarTema() { document.documentElement.dataset.tema = tema === 'auto' ? (sistema.matches ? 'escuro' : 'claro') : tema; }
sistema.addEventListener('change', aplicarTema);
const mudar = (t: Tema) => { tema = t; try { localStorage.setItem(CHAVE, t); } catch { /* vale só agora */ } aplicarTema(); ouvintes.forEach((f) => f()); };
export const useTema = () => [useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => tema), mudar] as const;
