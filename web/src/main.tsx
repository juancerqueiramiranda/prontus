import '@fontsource-variable/gabarito';
import '@fontsource-variable/onest';
import { Tooltip } from '@base-ui/react/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './estilo/index.css';
import { Abertura, temAbertura } from './telas/Abertura';
import { aplicarTema } from './tema';

aplicarTema();
const comAbertura = temAbertura();
const consultas = new QueryClient({ defaultOptions: { queries: { staleTime: 5_000, refetchOnWindowFocus: true } } });
createRoot(document.getElementById('raiz')!).render(
  <StrictMode><QueryClientProvider client={consultas}><Tooltip.Provider delay={250} closeDelay={60}><App />{comAbertura && <Abertura />}</Tooltip.Provider></QueryClientProvider></StrictMode>,
);
