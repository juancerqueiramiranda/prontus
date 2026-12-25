import type { Sala } from '../dominio';
import { SEM_BLOCO, porLugar } from '../lugares';

/** Botões para ver um bloco só. Com um bloco ou poucas salas, não aparece. */
export function FiltroDeBloco({ salas, valor, aoMudar }: { salas: Sala[]; valor: string | null; aoMudar: (bloco: string | null) => void }) {
  const blocos = porLugar(salas);
  if (salas.length <= 12 || blocos.length < 2) return null;
  return (
    <div className="filtro-bloco" role="group" aria-label="Mostrar só um bloco">
      {blocos.map((b) => { const nome = b.bloco ?? SEM_BLOCO; return <button key={nome} type="button" aria-pressed={valor === nome} onClick={() => aoMudar(valor === nome ? null : nome)}>{nome}<span>{b.total}</span></button>; })}
    </div>
  );
}
export const noBloco = (s: Sala, bloco: string | null) => !bloco || (s.bloco ?? SEM_BLOCO).toLowerCase() === bloco.toLowerCase();
