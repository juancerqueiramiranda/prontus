import { useLayoutEffect, useRef, useState } from 'react';
import { MarcaGrande } from '../ui/MarcaGrande';

/*
  A abertura do Prontus, em menos de dois segundos: a tela toda verde se desfaz em pontos,
  os pontos formam a campainha, ela toca e o sistema aparece. Um clique ou uma tecla pula.
*/
const DESFAZ = 110; const JUNTA = 330; const FORMADA = 960; const SAI = 1560; const FIM = 1940;
/** Distância entre os pontos da campainha, na caixa de 120 x 104 do desenho. */
const PASSO = 3.5;

const entre = (a: number, b: number, p: number) => a + (b - a) * p;
const fatia = (t: number, inicio: number, dura: number) => Math.min(1, Math.max(0, (t - inicio) / dura));
const suave = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
/** Mistura duas cores escritas como #0f4232. */
const tinta = (de: string, para: string, p: number) => `rgb(${[1, 3, 5].map((i) => Math.round(entre(parseInt(de.slice(i, i + 2), 16), parseInt(para.slice(i, i + 2), 16), p))).join(' ')})`;
/** Um sorteio que dá sempre o mesmo resultado para o mesmo número. */
const sorteio = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

function pontosDaCampainha() {
  const forma = new Path2D('M8 78a52 52 0 0 1 104 0z'); forma.rect(52, 6, 16, 26); forma.roundRect(38, 0, 44, 13, 6.5); forma.roundRect(0, 87, 120, 17, 4);
  const lapis = document.createElement('canvas').getContext('2d')!; const pontos: [number, number][] = [];
  for (let x = PASSO / 2; x < 120; x += PASSO) for (let y = PASSO / 2; y < 104; y += PASSO) if (lapis.isPointInPath(forma, x, y)) pontos.push([x, y]);
  return pontos;
}

const CHAVE = 'prontus-abertura';
/** No programa ela aparece sempre que ele abre. No site, uma vez por visita, e não a cada página recarregada. */
export function temAbertura() {
  const raiz = document.documentElement;
  if (raiz.classList.contains('com-abertura')) return true;
  try { if (sessionStorage.getItem(CHAVE)) return false; sessionStorage.setItem(CHAVE, 'sim'); } catch { return false; }
  raiz.classList.add('com-abertura');
  return true;
}

export function Abertura() {
  const [fase, setFase] = useState<'pontos' | 'toca' | 'sai' | 'fim'>(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'fim' : 'pontos'));
  const tela = useRef<HTMLCanvasElement>(null); const marca = useRef<HTMLDivElement>(null);
  const parada = fase === 'fim';

  useLayoutEffect(() => {
    const raiz = document.documentElement;
    if (parada) { raiz.classList.remove('com-abertura'); return; }
    const canvas = tela.current!; const lapis = canvas.getContext('2d')!; const nitidez = Math.min(2, devicePixelRatio);
    const L = innerWidth; const A = innerHeight; canvas.width = L * nitidez; canvas.height = A * nitidez; lapis.scale(nitidez, nitidez);
    const alvo = marca.current!.querySelector('svg')!.getBoundingClientRect(); const escala = alvo.width / 120;
    const pontos = pontosDaCampainha();
    const colunas = Math.ceil(Math.sqrt((pontos.length * L) / A)); const linhas = Math.ceil(pontos.length / colunas); const l = L / colunas; const a = A / linhas; const longe = Math.hypot(L, A) / 2;
    // Os dois lados estão em ordem de coluna, então cada ponto vai para um lugar parecido com o dele e ninguém se cruza.
    const graos = Array.from({ length: colunas * linhas }, (_, i) => {
      const x = (Math.floor(i / linhas) + 0.5) * l; const y = ((i % linhas) + 0.5) * a; const [px, py] = pontos[Math.floor((i / (colunas * linhas)) * pontos.length)]!;
      return { x, y, fx: alvo.left + px * escala, fy: alvo.top + py * escala, centro: 1 - Math.hypot(x - L / 2, y - A / 2) / longe, sorte: sorteio(i) };
    });
    const cheio = Math.hypot(l, a) / 2 + 1; const solto = Math.min(l, a) * 0.2; const final = PASSO * escala * 0.66;
    const cor = getComputedStyle(raiz).getPropertyValue('--campainha').trim(); const verde = getComputedStyle(raiz).getPropertyValue('--marca').trim();

    let quadro = 0; let inicio = 0; let atual = 'pontos';
    const pular = () => { if (atual !== 'sai') inicio = performance.now() - SAI; };
    const passar = (agora: number) => {
      inicio ||= agora;
      // Se o sistema ainda está carregando, a campainha espera por ele na tela.
      if (atual === 'toca' && agora - inicio >= SAI && document.querySelector('.abrindo[aria-busy]')) inicio = agora - SAI + 1;
      const t = agora - inicio;
      if (t < FORMADA) {
        lapis.clearRect(0, 0, L, A);
        lapis.fillStyle = tinta(verde, cor, fatia(t, DESFAZ, 500));
        lapis.beginPath();
        for (const g of graos) {
          // As beiradas se desfazem primeiro, e o meio por último.
          const abre = suave(fatia(t, DESFAZ + g.centro * 170, 300)); const vai = suave(fatia(t, JUNTA + g.centro * 120 + g.sorte * 90, 420)); const curva = Math.sin(vai * Math.PI) * (g.sorte - 0.5) * 90;
          const x = entre(g.x, g.fx, vai) + curva; const y = entre(g.y, g.fy, vai) - curva * 0.6; const r = entre(entre(cheio, solto, abre), final, vai);
          lapis.moveTo(x + r, y); lapis.arc(x, y, r, 0, Math.PI * 2);
        }
        lapis.fill();
      }
      const nova = t >= SAI ? 'sai' : t >= FORMADA ? 'toca' : 'pontos';
      if (nova !== atual) { atual = nova; lapis.clearRect(0, 0, L, A); setFase(nova); if (nova === 'sai') sair(marca.current!); }
      if (t >= FIM) setFase('fim'); else quadro = requestAnimationFrame(passar);
    };
    quadro = requestAnimationFrame(passar);
    addEventListener('pointerdown', pular); addEventListener('keydown', pular);
    return () => { cancelAnimationFrame(quadro); removeEventListener('pointerdown', pular); removeEventListener('keydown', pular); };
  }, [parada]);

  if (parada) return null;
  return <div className={`abertura abertura-${fase}`} aria-hidden="true"><canvas ref={tela} /><div ref={marca}><MarcaGrande tocando={fase !== 'pontos'} /></div></div>;
}

/** Na tela de entrada, a campainha da abertura vai para o lugar da campainha de lá. No sistema, ela só some. */
function sair(marca: HTMLElement) {
  const de = marca.getBoundingClientRect(); const para = document.querySelector('.entrar .marca-grande')?.getBoundingClientRect(); const tempo = { duration: FIM - SAI, easing: 'cubic-bezier(.32, .72, 0, 1)', fill: 'forwards' } as const;
  if (para) marca.animate({ transform: `translate(${para.left + para.width / 2 - de.left - de.width / 2}px, ${para.top + para.height / 2 - de.top - de.height / 2}px) scale(${para.width / de.width})` }, tempo);
  else marca.animate({ opacity: 0, transform: 'scale(.92)' }, { ...tempo, duration: 220 });
}
