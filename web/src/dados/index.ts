import { fonteApi } from './api';
import { fonteDemo } from './demo';

// VITE_FONTE=api liga o site ao servidor. Sem isso, ele abre como demonstração.
export const fonte = import.meta.env.VITE_FONTE === 'api' ? fonteApi : fonteDemo;
export { recomecarDemo } from './demo';
export { Aviso } from './fonte';
