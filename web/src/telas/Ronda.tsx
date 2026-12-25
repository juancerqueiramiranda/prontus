import { useMudar, useSalas } from '../consultas';
import { fonte } from '../dados';
import { haQuanto, primeiroNome, type Sala } from '../dominio';
import { Botao, Dica, avisar } from '../ui/basicos';
import { Icone } from '../ui/Icone';

const hoje = (s: Sala) => !!s.ronda && new Date(s.ronda.em).toDateString() === new Date().toDateString();

/** A volta pelas salas: em cada uma, um toque diz se está tudo certo ou se tem problema. */
export function Ronda({ aoAbrir }: { aoAbrir: (salaId: number) => void }) {
  const { data: salas = [] } = useSalas();
  const marcar = useMudar(({ s, ok }: { s: Sala; ok: boolean }) => fonte.registrarRonda(s.id, ok), (_r, { s, ok }) => { if (ok) avisar(`${s.nome} conferida.`); else aoAbrir(s.id); });
  const ativas = salas.filter((s) => s.ativa); const feitas = ativas.filter(hoje);
  const faltam = ativas.filter((s) => !hoje(s)).sort((a, b) => (a.ronda?.em ?? '').localeCompare(b.ronda?.em ?? ''));
  return (
    <section className="painel pagina">
      <header className="ronda-topo">
        <h1>Ronda de hoje</h1>
        <p>{!ativas.length ? 'Nenhuma sala cadastrada.' : !faltam.length ? 'Todas as salas conferidas.' : `Faltam ${faltam.length} de ${ativas.length} salas. As que estão há mais tempo sem visita vêm primeiro.`}</p>
        <div className="ronda-barra" role="progressbar" aria-valuemin={0} aria-valuemax={ativas.length} aria-valuenow={feitas.length} aria-label="Salas conferidas hoje">
          {/* Um pedaço para cada sala, na ordem em que foram feitas. */}
          {[...feitas, ...faltam].map((s) => <Dica key={s.id} texto={s.nome}><i className={hoje(s) ? (s.ronda!.tudoCerto ? 'boa' : 'ruim') : ''} /></Dica>)}
        </div>
      </header>
      {faltam.length > 0 && <ul className="ronda-lista">{faltam.map((s) => <ItemRonda key={s.id} s={s} aoMarcar={(ok) => marcar.mutate({ s, ok })} />)}</ul>}
      {feitas.length > 0 && <><h2 className="ronda-titulo">Já passei</h2><ul className="ronda-lista">{feitas.map((s) => <ItemRonda key={s.id} s={s} aoMarcar={(ok) => marcar.mutate({ s, ok })} />)}</ul></>}
    </section>
  );
}
function ItemRonda({ s, aoMarcar }: { s: Sala; aoMarcar: (ok: boolean) => void }) {
  const feita = hoje(s);
  return (
    <li>
      <span className={`peca peca-${!s.ronda ? 'fim' : s.ronda.tudoCerto ? 'normal' : 'urgente'}`}><Icone nome="porta" t={22} peso="duo" /></span>
      <span className="linha-texto"><strong>{s.nome}<em>{s.local}</em></strong><span>{s.ronda ? `${s.ronda.tudoCerto ? 'Tudo certo' : 'Tinha problema'}, há ${haQuanto(s.ronda.em)}, ${primeiroNome(s.ronda.por)}` : 'Ninguém passou por aqui ainda'}</span></span>
      <Botao icone="alerta" tipo="suave" className="encolhe ronda-ruim" onClick={() => aoMarcar(false)}>Tem problema</Botao>
      <Botao icone="check" tipo="suave" className="encolhe ronda-bom" onClick={() => aoMarcar(true)}>{feita ? 'Conferir de novo' : 'Tudo certo'}</Botao>
    </li>
  );
}
