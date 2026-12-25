import { Campainha } from './Icone';

/** A campainha com o nome embaixo. Ao tocar, o som passa pelas letras do meio para as pontas. */
export function MarcaGrande({ tocando }: { tocando: boolean }) {
  return (
    <span className={`marca-grande${tocando ? ' marca-tocando' : ''}`}>
      <Campainha ondas tocando={tocando} />
      <b aria-label="prontus">{[...'prontus'].map((letra, i) => <i key={i} aria-hidden="true" style={{ animationDelay: `${150 + Math.abs(i - 3) * 50}ms` }}>{letra}</i>)}</b>
    </span>
  );
}
