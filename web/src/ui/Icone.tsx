import type { ReactNode } from 'react';

// Ícones do Prontus. Seguem a campainha da logo: formas cheias, cantos levemente
// redondos e um respiro separando a base. Os de ação (fechar, enviar...) são traços.
const T = (d: string, extra?: ReactNode) => (
  <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={d} />{extra}</g>
);
const F = (d: string, extra?: ReactNode) => <g fill="currentColor"><path fillRule="evenodd" d={d} />{extra}</g>;

const DESENHOS = {
  // marca e menu
  campainha: F('M8.9 2h6.2a1.3 1.3 0 0 1 0 2.6h-1.5v1.7a8.6 8.6 0 0 1 7 8.5v.7H3.4v-.7a8.6 8.6 0 0 1 7-8.5V4.6H8.9a1.3 1.3 0 0 1 0-2.6zM3 17.6h18a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-1.4a1 1 0 0 1 1-1z'),
  fila: F('M4.5 3h15A2.5 2.5 0 0 1 22 5.5v3a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 8.5v-3A2.5 2.5 0 0 1 4.5 3zM4 13.3h16a1.4 1.4 0 0 1 1.4 1.4v.6a1.4 1.4 0 0 1-1.4 1.4H4a1.4 1.4 0 0 1-1.4-1.4v-.6A1.4 1.4 0 0 1 4 13.3zM6.2 19h11.6a1 1 0 0 1 0 2H6.2a1 1 0 0 1 0-2z'),
  porta: F('M7.5 2h9A2.5 2.5 0 0 1 19 4.5V18H5V4.5A2.5 2.5 0 0 1 7.5 2zM15.3 9a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zM3 19.8h18a1.1 1.1 0 0 1 0 2.2H3a1.1 1.1 0 0 1 0-2.2z'),
  ronda: F('M9.5 1.5h5A1.5 1.5 0 0 1 16 3v.5h1.5A2.5 2.5 0 0 1 20 6v13.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19.5V6a2.5 2.5 0 0 1 2.5-2.5H8V3a1.5 1.5 0 0 1 1.5-1.5zM16.7 9.7l-1.6-1.6-4.3 4.5-1.9-1.9-1.6 1.6 3.5 3.5z'),
  barras: F('M4 11h2.5A1.5 1.5 0 0 1 8 12.5V17H2.5v-4.5A1.5 1.5 0 0 1 4 11zM10.75 3h2.5a1.5 1.5 0 0 1 1.5 1.5V17h-5.5V4.5a1.5 1.5 0 0 1 1.5-1.5zM17.5 7.5H20A1.5 1.5 0 0 1 21.5 9v8H16V9a1.5 1.5 0 0 1 1.5-1.5zM3.1 19h17.8a1.1 1.1 0 0 1 0 2.2H3.1a1.1 1.1 0 0 1 0-2.2z'),
  pessoas: F('M12 2.5a4.7 4.7 0 1 1 0 9.4 4.7 4.7 0 0 1 0-9.4zM12 13.8c4.7 0 8.5 2.9 8.5 6.5a1.2 1.2 0 0 1-1.2 1.2H4.7a1.2 1.2 0 0 1-1.2-1.2c0-3.6 3.8-6.5 8.5-6.5z'),
  // o que deu problema
  ar: F('M5 3.5h14A3 3 0 0 1 22 6.5V11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6.5a3 3 0 0 1 3-3zM6 8.7a.9.9 0 0 0 0 1.8h12a.9.9 0 0 0 0-1.8z', <path d="M7 16c0 1.5-1.3 1.7-1.3 3.2M12 16v4.5M17 16c0 1.5 1.3 1.7 1.3 3.2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />),
  projetor: F('M4.5 5.5h15A2.5 2.5 0 0 1 22 8v6.5a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 14.5V8a2.5 2.5 0 0 1 2.5-2.5zM15.3 7.5a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5zM5.8 8.5a1 1 0 0 0 0 2h2.4a1 1 0 0 0 0-2zM15.3 9.6a1.65 1.65 0 1 1 0 3.3 1.65 1.65 0 0 1 0-3.3zM5 18.8h3v1.1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM16 18.8h3v1.1a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1z'),
  rede: <><path d="M2.5 9.3a14 14 0 0 1 19 0M6 13.3a8.9 8.9 0 0 1 12 0" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /><circle cx="12" cy="18" r="2.3" fill="currentColor" /></>,
  computador: F('M4.5 3h15A2.5 2.5 0 0 1 22 5.5v8a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 13.5v-8A2.5 2.5 0 0 1 4.5 3zM7.5 18.3h9a1.2 1.2 0 0 1 0 2.4h-9a1.2 1.2 0 0 1 0-2.4z'),
  impressora: F('M8 2h8a1.3 1.3 0 0 1 1.3 1.3V6H6.7V3.3A1.3 1.3 0 0 1 8 2zM4.5 7.8h15a2.5 2.5 0 0 1 2.5 2.5V15a2 2 0 0 1-2 2h-.9v-3.7H4.9V17H4a2 2 0 0 1-2-2v-4.7a2.5 2.5 0 0 1 2.5-2.5zM6.7 15.1h10.6v5.6A1.3 1.3 0 0 1 16 22H8a1.3 1.3 0 0 1-1.3-1.3z'),
  som: F('M11.2 3.6A1 1 0 0 1 13 4.3v15.4a1 1 0 0 1-1.8.7L7 16.5H3.5A1.5 1.5 0 0 1 2 15V9a1.5 1.5 0 0 1 1.5-1.5H7z', <path d="M16.3 8.8a4.5 4.5 0 0 1 0 6.4M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />),
  luz: F('M12 1.8a7.2 7.2 0 0 1 4.2 13.05c-.7.5-1.1 1.15-1.1 1.85H8.9c0-.7-.4-1.35-1.1-1.85A7.2 7.2 0 0 1 12 1.8zM9.2 18.4h5.6a.9.9 0 0 1 .9.9 2.9 2.9 0 0 1-2.9 2.9h-1.6a2.9 2.9 0 0 1-2.9-2.9.9.9 0 0 1 .9-.9z'),
  moveis: F('M8 2h8a2 2 0 0 1 2 2v6.5H6V4a2 2 0 0 1 2-2zM5.2 12.2h13.6a1.7 1.7 0 0 1 1.7 1.7v.4a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7v-.4a1.7 1.7 0 0 1 1.7-1.7zM6 17.7h2.6v3.2a1.3 1.3 0 0 1-2.6 0zM15.4 17.7H18v3.2a1.3 1.3 0 0 1-2.6 0z'),
  outro: F('M14.9 2.3a6 6 0 0 0-6.6 8.2l-5.5 5.5a2.7 2.7 0 0 0 0 3.8l1.4 1.4a2.7 2.7 0 0 0 3.8 0l5.5-5.5a6 6 0 0 0 8.2-6.6l-3.5 3.5-3.5-.7-.7-3.5z'),
  // situação do chamado
  relogio: T('M12 7.5V12l3 2', <circle cx="12" cy="12" r="9" />),
  andamento: F('M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM12 5a7 7 0 1 0 7 7h-7z'),
  pausa: F('M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM9.5 8A1.2 1.2 0 0 0 8.3 9.2v5.6a1.2 1.2 0 0 0 2.4 0V9.2A1.2 1.2 0 0 0 9.5 8zM14.5 8a1.2 1.2 0 0 0-1.2 1.2v5.6a1.2 1.2 0 0 0 2.4 0V9.2A1.2 1.2 0 0 0 14.5 8z'),
  pronto: F('M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM17.2 9.4l-1.7-1.7-4.9 5.1-2.1-2.1-1.7 1.7 3.8 3.8z'),
  bandeira: F('M5.2 2A1.2 1.2 0 0 1 6.4 3.2h11.9a1.2 1.2 0 0 1 1 1.9L16.7 9l2.6 3.9a1.2 1.2 0 0 1-1 1.9H6.4v6a1.2 1.2 0 0 1-2.4 0V3.2A1.2 1.2 0 0 1 5.2 2z'),
  // ações
  mais: T('M12 5v14M5 12h14'), x: T('M6 6l12 12M18 6L6 18'), check: T('M5 12.5l4.7 4.7L19.5 7'),
  buscar: T('M20.5 20.5l-4.6-4.6', <circle cx="10.5" cy="10.5" r="7" />),
  direita: T('M9 5l7 7-7 7'), baixo: T('M5 9l7 7 7-7'), voltar: T('M19 12H5M11.5 5.5L5 12l6.5 6.5'),
  enviar: T('M12 19.5V4.5M5.5 11L12 4.5 18.5 11'),
  foto: F('M9.5 3.5h5a1.7 1.7 0 0 1 1.45.8L16.9 6h2.6A2.5 2.5 0 0 1 22 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 17.5v-9A2.5 2.5 0 0 1 4.5 6h2.6l.95-1.7a1.7 1.7 0 0 1 1.45-.8zM12 8.8a4.2 4.2 0 1 0 0 8.4 4.2 4.2 0 0 0 0-8.4z', <circle cx="12" cy="13" r="2" />),
  cadeado: F('M12 2a5 5 0 0 1 5 5v2.5h.5A2.5 2.5 0 0 1 20 12v7.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19.5V12a2.5 2.5 0 0 1 2.5-2.5H7V7a5 5 0 0 1 5-5zM12 4.4A2.6 2.6 0 0 0 9.4 7v2.5h5.2V7A2.6 2.6 0 0 0 12 4.4z'),
  link: T('M10 14a4.5 4.5 0 0 0 6.4 0l3-3A4.5 4.5 0 0 0 13 4.6l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1'),
  reabrir: T('M4 9.5A8.5 8.5 0 1 1 3.5 13M4 4v5.5h5.5'),
  sol: T('M12 2.5v1.8M12 19.7v1.8M2.5 12h1.8M19.7 12h1.8M5.3 5.3l1.2 1.2M17.5 17.5l1.2 1.2M18.7 5.3l-1.2 1.2M6.5 17.5l-1.2 1.2', <circle cx="12" cy="12" r="4" fill="currentColor" />),
  lua: F('M10.3 2.6a.9.9 0 0 1 .9 1.25A8 8 0 0 0 20.1 14.8a.9.9 0 0 1 1.05 1.25A10 10 0 1 1 10.3 2.6z'),
  aparelho: T('M4 5.5h16v10.5H4zM9 20h6'),
  sair: T('M14 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H14M10.5 12H21M17.5 8.5L21 12l-3.5 3.5'),
  qr: F('M4 2.5h5A1.5 1.5 0 0 1 10.5 4v5A1.5 1.5 0 0 1 9 10.5H4A1.5 1.5 0 0 1 2.5 9V4A1.5 1.5 0 0 1 4 2.5zM5 5v3h3V5zM15 2.5h5A1.5 1.5 0 0 1 21.5 4v5a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 13.5 9V4A1.5 1.5 0 0 1 15 2.5zM16 5v3h3V5zM4 13.5h5a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 9 21.5H4A1.5 1.5 0 0 1 2.5 20v-5A1.5 1.5 0 0 1 4 13.5zM5 16v3h3v-3zM13.5 13.5h3v3h-3zM18.5 13.5h3v3h-3zM16.3 16.5h2.4v2.5h-2.4zM13.5 19h3v2.5h-3zM18.5 19h3v2.5h-3z'),
  teclado: T('M3.5 6h17A1.5 1.5 0 0 1 22 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 16.5v-9A1.5 1.5 0 0 1 3.5 6zM6.5 10h.01M10.2 10h.01M13.8 10h.01M17.5 10h.01M8 14h8'),
  mudo: F('M11.2 3.6A1 1 0 0 1 13 4.3v15.4a1 1 0 0 1-1.8.7L7 16.5H3.5A1.5 1.5 0 0 1 2 15V9a1.5 1.5 0 0 1 1.5-1.5H7z', <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />),
  alerta: F('M10 3.2a2.3 2.3 0 0 1 4 0l8 14a2.3 2.3 0 0 1-2 3.45H4a2.3 2.3 0 0 1-2-3.45zM12 7.8a1.2 1.2 0 0 0-1.2 1.2v4.2a1.2 1.2 0 0 0 2.4 0V9A1.2 1.2 0 0 0 12 7.8zM12 15.4a1.35 1.35 0 1 0 0 2.7 1.35 1.35 0 0 0 0-2.7z'),
  olho: F('M12 4.5c5 0 8.7 3.6 9.9 6.7a2.2 2.2 0 0 1 0 1.6C20.7 15.9 17 19.5 12 19.5S3.3 15.9 2.1 12.8a2.2 2.2 0 0 1 0-1.6C3.3 8.1 7 4.5 12 4.5zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', <circle cx="12" cy="12" r="1.9" />),
} satisfies Record<string, ReactNode>;

export type NomeIcone = keyof typeof DESENHOS;

export function Icone({ nome, t = 20, className }: { nome: NomeIcone; t?: number; className?: string }) {
  return <svg className={className} width={t} height={t} viewBox="0 0 24 24" aria-hidden="true" focusable="false">{DESENHOS[nome]}</svg>;
}

const POR_CATEGORIA: Record<string, NomeIcone> = {
  'Ar-condicionado': 'ar', Projetor: 'projetor', 'Rede e internet': 'rede', Computador: 'computador',
  Impressora: 'impressora', Som: 'som', Iluminação: 'luz', Móveis: 'moveis',
};
export const iconeDaCategoria = (nome: string): NomeIcone => POR_CATEGORIA[nome] ?? 'outro';

/** A campainha da logo, com o botão solto para poder ser apertado na animação. */
export function Campainha({ t = 28, tocando = false }: { t?: number; tocando?: boolean }) {
  return (
    <svg className={`campainha${tocando ? ' tocando' : ''}`} width={t} height={(t * 104) / 120} viewBox="0 0 120 104" fill="currentColor" aria-hidden="true">
      <g className="campainha-botao"><rect x="52" y="6" width="16" height="26" /><rect x="38" width="44" height="13" rx="6.5" /></g>
      <path className="campainha-sino" d="M8 78a52 52 0 0 1 104 0z" />
      <rect y="87" width="120" height="17" rx="4" />
    </svg>
  );
}
