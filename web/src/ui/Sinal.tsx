import { Campainha, Icone, iconeDaCategoria } from './Icone';

/** Segundos até o aviso chegar e o botão da campainha descer: o som sai junto com a batida. */
export const CHEGADA = 0.8;
const PONTOS = Array.from({ length: 9 }, (_, i) => `${120 + i * 60}ms`);

/** O aviso sai da sala, corre pelo fio e toca a campainha da TI. Para tocar de novo, troque a key. */
export function Sinal({ sala, problema, parada = false }: { sala: string; problema: string; parada?: boolean }) {
  return (
    <span className="sinal">
      <span className="sinal-ponta"><span className={`sinal-peca${parada ? ' sinal-parada' : ''}`}><Icone nome={iconeDaCategoria(problema)} t={34} peso="duo" /></span><b>{sala}</b></span>
      <span className="sinal-fio">{PONTOS.map((atraso) => <i key={atraso} style={{ animationDelay: atraso }} />)}</span>
      <span className="sinal-ponta"><span className="sinal-peca sinal-ti"><Campainha t={38} tocando /></span><b>TI</b></span>
    </span>
  );
}
