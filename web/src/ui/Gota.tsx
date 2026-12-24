import { useLayoutEffect, useRef, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { Icone, type NomeIcone } from './Icone';

// A cápsula que desliza até o item marcado. A ponta da frente sai antes e a de trás vem
// depois, então ela estica no caminho e se acomoda no lugar. É o mesmo movimento do Mainstock.
type Trecho = { ini: number; fim: number };
const PASSOS = 36;
const saida = (t: number) => 1 - (1 - t) ** 2;
const entraESai = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const limitar = (t: number, a = 0, b = 1) => Math.min(b, Math.max(a, t));
const misturar = (a: number, b: number, t: number) => a + (b - a) * t;
export const menosMovimento = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function quadrosDaGota(de: Trecho, para: Trecho, limite: Trecho): Trecho[] {
  const rumo = Math.sign(para.ini + para.fim - (de.ini + de.fim)) || 1;
  const percurso = Math.max(Math.abs(para.ini - de.ini), Math.abs(para.fim - de.fim));
  const passa = Math.min(5, percurso * 0.05) * rumo;
  const minimo = Math.min(de.fim - de.ini, para.fim - para.ini);
  const quadros: Trecho[] = [];
  for (let i = 0; i < PASSOS; i += 1) {
    const t = i / PASSOS;
    const frente = saida(limitar(t / 0.6));
    const tras = entraESai(limitar((t - 0.12) / 0.88));
    const folga = passa * Math.sin(Math.PI * limitar((t - 0.32) / 0.6));
    let ini = rumo > 0 ? misturar(de.ini, para.ini, tras) : misturar(de.ini, para.ini, frente) + folga;
    let fim = rumo > 0 ? misturar(de.fim, para.fim, frente) + folga : misturar(de.fim, para.fim, tras);
    ini = limitar(ini, limite.ini, limite.fim);
    fim = limitar(fim, limite.ini, limite.fim);
    if (fim - ini < minimo) { if (rumo > 0) ini = fim - minimo; else fim = ini + minimo; }
    quadros.push({ ini, fim });
  }
  quadros.push(para);
  return quadros;
}

interface GotaProps extends HTMLAttributes<HTMLDivElement> { ativo: string | null; eixo?: 'x' | 'y'; children: ReactNode }

export function Gota({ ativo, eixo = 'x', className = '', children, ...resto }: GotaProps) {
  const caixa = useRef<HTMLDivElement>(null);
  const gota = useRef<HTMLSpanElement>(null);
  const estado = useRef<{ em: Trecho | null; anim: Animation | null }>({ em: null, anim: null });

  useLayoutEffect(() => {
    const el = gota.current!; const pai = caixa.current!; const st = estado.current;
    const [pos, tam] = eixo === 'x' ? (['left', 'width'] as const) : (['top', 'height'] as const);
    const medir = (alvo: HTMLElement): Trecho => (eixo === 'x'
      ? { ini: alvo.offsetLeft, fim: alvo.offsetLeft + alvo.offsetWidth }
      : { ini: alvo.offsetTop, fim: alvo.offsetTop + alvo.offsetHeight });
    const por = (q: Trecho) => { el.style[pos] = `${q.ini}px`; el.style[tam] = `${q.fim - q.ini}px`; };

    const ajustar = (animar: boolean) => {
      const itens = [...pai.querySelectorAll<HTMLElement>('[data-gota]')];
      const alvo = itens.find((i) => i.dataset.gota === ativo);
      if (!alvo || !alvo.offsetWidth) { el.style.opacity = '0'; st.em = null; return; }
      const para = medir(alvo);
      let de = st.em;
      if (st.anim?.playState === 'running') {
        const cs = getComputedStyle(el); const ini = parseFloat(cs[pos]);
        de = { ini, fim: ini + parseFloat(cs[tam]) };
      }
      st.anim?.cancel(); st.anim = null; st.em = para;
      el.style.opacity = '1';
      por(para);
      if (!animar || !de || menosMovimento() || (Math.abs(de.ini - para.ini) < 0.5 && Math.abs(de.fim - para.fim) < 0.5)) return;
      const todas = itens.map(medir);
      const limite = { ini: Math.min(...todas.map((q) => q.ini)), fim: Math.max(...todas.map((q) => q.fim)) };
      const percurso = Math.abs(para.ini - de.ini);
      st.anim = el.animate(
        quadrosDaGota(de, para, limite).map((q) => ({ [pos]: `${q.ini}px`, [tam]: `${q.fim - q.ini}px` })),
        { duration: Math.min(540, 380 + percurso * 0.3), easing: 'linear' },
      );
    };
    ajustar(true);
    // Se a tela muda de tamanho, a cápsula acompanha sem animar.
    let primeira = true;
    const olho = new ResizeObserver(() => { if (primeira) { primeira = false; return; } if (st.anim?.playState !== 'running') ajustar(false); });
    olho.observe(pai);
    return () => olho.disconnect();
  }, [ativo, eixo, children]);

  return (
    <div ref={caixa} className={`gota gota-${eixo} ${className}`} {...resto}>
      <span ref={gota} className="gota-corpo" aria-hidden="true" />
      {children}
    </div>
  );
}

export interface Opcao<V extends string> { valor: V; rotulo: string; icone?: NomeIcone; contagem?: number }

/** Abas em cápsula: funcionam com clique e com as setas do teclado. */
export function Capsulas<V extends string>({ opcoes, valor, aoMudar, nome, papel = 'radiogroup', soIcone = false, className = '' }: {
  opcoes: Opcao<V>[]; valor: V; aoMudar: (v: V) => void; nome: string; papel?: 'radiogroup' | 'tablist'; soIcone?: boolean; className?: string;
}) {
  const aba = papel === 'tablist';
  const teclar = (e: KeyboardEvent<HTMLDivElement>) => {
    const passo = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!passo) return;
    e.preventDefault(); e.stopPropagation();
    const i = (opcoes.findIndex((o) => o.valor === valor) + passo + opcoes.length) % opcoes.length;
    aoMudar(opcoes[i]!.valor);
    e.currentTarget.querySelector<HTMLElement>(`[data-gota="${opcoes[i]!.valor}"]`)?.focus();
  };
  return (
    <Gota ativo={valor} className={`capsulas ${className}`} role={papel} aria-label={nome} onKeyDown={teclar}>
      {opcoes.map((o) => {
        const on = o.valor === valor;
        return (
          <button key={o.valor} type="button" data-gota={o.valor} role={aba ? 'tab' : 'radio'} tabIndex={on ? 0 : -1}
            {...(aba ? { 'aria-selected': on } : { 'aria-checked': on })} aria-label={soIcone ? o.rotulo : undefined} onClick={() => aoMudar(o.valor)}>
            {o.icone && <Icone nome={o.icone} t={17} />}
            {!soIcone && <span>{o.rotulo}</span>}
            {o.contagem !== undefined && <b>{o.contagem}</b>}
          </button>
        );
      })}
    </Gota>
  );
}
