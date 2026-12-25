import { useId } from 'react';
import { DESENHOS, type Peso } from './desenhos';

export type NomeIcone = keyof typeof DESENHOS | 'campainha';

// A campainha da logo, em uma caixa de 120 x 104.
const LOGO = (
  <>
    <g className="campainha-botao"><rect x="52" y="6" width="16" height="26" /><rect x="38" width="44" height="13" rx="6.5" /></g>
    <path className="campainha-sino" d="M8 78a52 52 0 0 1 104 0z" />
    <rect y="87" width="120" height="17" rx="4" />
  </>
);

/** Todos os ícones têm a mesma origem e o mesmo traço. O "duo" é o das categorias e o "cheio" é o dos sinais, como pronto e alerta. */
export function Icone({ nome, t = 20, peso = 'traco', className }: { nome: NomeIcone; t?: number; peso?: Peso; className?: string | undefined }) {
  const base = { className: `icone${className ? ` ${className}` : ''}`, width: t, height: t, fill: 'currentColor', 'aria-hidden': true, focusable: false } as const;
  if (nome === 'campainha') return <svg {...base} viewBox="-10 -18 140 140">{LOGO}</svg>;
  const d: { traco?: string; cheio?: string; duo?: [string, string] } = DESENHOS[nome];
  if (peso === 'duo' && d.duo) return <svg {...base} viewBox="0 0 256 256"><path d={d.duo[0]} opacity=".22" /><path d={d.duo[1]} /></svg>;
  return <svg {...base} viewBox="0 0 256 256"><path d={(peso === 'cheio' ? d.cheio : d.traco) ?? d.traco ?? d.cheio} /></svg>;
}

const POR_CATEGORIA: Record<string, NomeIcone> = {
  'Ar-condicionado': 'ar', Projetor: 'projetor', 'Rede e internet': 'rede', Computador: 'computador',
  Impressora: 'impressora', Som: 'som', Iluminação: 'luz', Móveis: 'moveis',
};
export const iconeDaCategoria = (nome: string): NomeIcone => POR_CATEGORIA[nome] ?? 'outro';

/** A campainha da logo em uma cor só, com o botão solto para poder ser apertado. */
export function Campainha({ t = 28, tocando = false }: { t?: number; tocando?: boolean }) {
  return (
    <svg className={`campainha${tocando ? ' tocando' : ''}`} width={t} height={(t * 104) / 120} viewBox="0 0 120 104" fill="currentColor" aria-hidden="true">{LOGO}</svg>
  );
}

const ONDAS = [128, 150, 172];
/** Um arco em volta do sino, de um lado (-1) ou do outro (1). */
const arco = (raio: number, lado: 1 | -1) => {
  const ponto = (graus: number) => { const a = (graus * Math.PI) / 180; return `${(120 + lado * raio * Math.cos(a)).toFixed(1)} ${(150 - raio * Math.sin(a)).toFixed(1)}`; };
  return `M${ponto(16)}A${raio} ${raio} 0 0 ${lado > 0 ? 0 : 1} ${ponto(52)}`;
};

/** A mesma campainha, agora de metal, para os momentos em que ela é a personagem: a entrada e o chamado aberto. */
export function Sino({ tocando = false }: { tocando?: boolean }) {
  const id = useId().replace(/[^\w-]/g, ''); const cor = (nome: string) => `url(#${id}${nome})`;
  return (
    <svg className={`sino${tocando ? ' tocando' : ''}`} viewBox="0 0 240 214" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}cupula`} x1="0" x2="1">
          <stop offset="0" stopColor="#7b8088" /><stop offset=".09" stopColor="#c3c7cd" /><stop offset=".26" stopColor="#fdfdfe" /><stop offset=".4" stopColor="#dfe2e6" />
          <stop offset=".62" stopColor="#a4a9b1" /><stop offset=".8" stopColor="#8a8f98" /><stop offset=".92" stopColor="#d3d6db" /><stop offset="1" stopColor="#868b94" />
        </linearGradient>
        <linearGradient id={`${id}sombra`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".35" stopColor="#fff" stopOpacity="0" /><stop offset=".72" stopColor="#1c1e24" stopOpacity=".05" /><stop offset="1" stopColor="#1c1e24" stopOpacity=".42" />
        </linearGradient>
        <linearGradient id={`${id}haste`} x1="0" x2="1"><stop offset="0" stopColor="#82878f" /><stop offset=".35" stopColor="#f4f5f6" /><stop offset="1" stopColor="#7d828a" /></linearGradient>
        <linearGradient id={`${id}botao`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2aa873" /><stop offset=".45" stopColor="#15794f" /><stop offset="1" stopColor="#0f4232" /></linearGradient>
        <linearGradient id={`${id}base`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#4a4d55" /><stop offset=".16" stopColor="#2e3037" /><stop offset="1" stopColor="#191a1e" /></linearGradient>
      </defs>
      <g className="sino-ondas">
        {ONDAS.map((r, i) => <g key={r} style={{ animationDelay: `${110 + i * 90}ms` }}><path d={arco(r, -1)} /><path d={arco(r, 1)} /></g>)}
      </g>
      <ellipse className="sino-chao" cx="120" cy="207" rx="126" ry="7" />
      <rect x="92" y="150" width="56" height="28" fill="#3a3c43" />
      <g className="sino-botao">
        <rect x="104" y="14" width="32" height="46" fill={cor('haste')} />
        <rect x="76" y="0" width="88" height="26" rx="13" fill={cor('botao')} /><rect x="86" y="4" width="68" height="6" rx="3" fill="#fff" opacity=".34" />
      </g>
      <g className="sino-cupula">
        <path d="M16 156a104 104 0 0 1 208 0z" fill={cor('cupula')} /><path d="M16 156a104 104 0 0 1 208 0z" fill={cor('sombra')} />
        <path d="M44 128a80 80 0 0 1 50-58" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity=".75" />
        <rect x="16" y="151" width="208" height="5" fill="#fff" opacity=".45" />
      </g>
      <rect x="0" y="172" width="240" height="34" rx="8" fill={cor('base')} />
    </svg>
  );
}
