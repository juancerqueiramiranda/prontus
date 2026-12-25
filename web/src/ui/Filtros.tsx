import type { Sala, TipoDeLugar } from '../dominio';
import { SEM_BLOCO, porLugar } from '../lugares';
import { Capsulas } from './Gota';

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

/** Separa salas de setores. Quem só usa um dos dois não vê o filtro. */
export function FiltroDeTipo<T extends TipoDeLugar | null>({ salas, valor, aoMudar, comTodos }: { salas: Sala[]; valor: T; aoMudar: (t: T) => void; comTodos?: boolean }) {
  const quantas = salas.filter((s) => s.tipo === 'SALA').length;
  if (!quantas || quantas === salas.length) return null;
  const opcoes = [...(comTodos ? [{ valor: 'TUDO', rotulo: 'Tudo', contagem: salas.length }] : []), { valor: 'SALA', rotulo: 'Salas', contagem: quantas }, { valor: 'SETOR', rotulo: 'Setores', contagem: salas.length - quantas }];
  return <Capsulas nome="Salas ou setores" valor={valor ?? 'TUDO'} aoMudar={(v) => aoMudar((v === 'TUDO' ? null : v) as T)} opcoes={opcoes} className="filtro-tipo" />;
}
