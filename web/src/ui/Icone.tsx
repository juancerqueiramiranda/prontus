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

/** Um arco em volta da campainha, de um lado (-1) ou do outro (1). */
const arco = (raio: number, lado: 1 | -1) => {
  const ponto = (graus: number) => { const a = (graus * Math.PI) / 180; return `${(60 + lado * raio * Math.cos(a)).toFixed(1)} ${(78 - raio * Math.sin(a)).toFixed(1)}`; };
  return `M${ponto(16)}A${raio} ${raio} 0 0 ${lado > 0 ? 0 : 1} ${ponto(52)}`;
};
const ONDAS = [65, 77, 89].map((raio) => arco(raio, -1) + arco(raio, 1));

/** A campainha da logo, com o botão solto para poder ser apertado. A grande é a da entrada e a do chamado aberto: solta ondas quando toca. */
export function Campainha({ t = 28, tocando = false, grande = false }: { t?: number; tocando?: boolean; grande?: boolean }) {
  return (
    <svg className={`campainha${grande ? ' campainha-grande' : ''}${tocando ? ' tocando' : ''}`} width={t} height={(t * 104) / 120} viewBox="0 0 120 104" fill="currentColor" aria-hidden="true">
      {grande && <g className="campainha-ondas">{ONDAS.map((d, i) => <path key={i} d={d} style={{ animationDelay: `${110 + i * 90}ms` }} />)}</g>}
      {LOGO}
    </svg>
  );
}
