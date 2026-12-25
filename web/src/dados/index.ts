import { fonteApi } from './api';
import { fonteDemo } from './demo';

const comServidor = import.meta.env.VITE_FONTE === 'api';
/** No site, o endereço com ?demo abre a demonstração, que não toca no sistema de verdade. */
export const visitando = comServidor && new URLSearchParams(location.search).has('demo');
export const abrirDemonstracao = () => { location.href = `${location.pathname}?demo`; };
export const sairDaDemonstracao = () => { location.href = location.pathname; };

// VITE_FONTE=api liga o site ao servidor. Sem isso, ele abre como demonstração.
export const fonte = comServidor && !visitando ? fonteApi : fonteDemo;
export { recomecarDemo } from './demo';
export { Aviso } from './fonte';
