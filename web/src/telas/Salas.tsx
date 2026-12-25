import { Fragment, useState } from 'react';
import { useChamados, useEu, useSalas } from '../consultas';
import { estaNaFila, haQuanto, semAcento, type ChamadoResumo, type Sala } from '../dominio';
import { parado } from '../lugares';
import { ir } from '../rota';
import { Botao, BotaoCampainha, Dica, Vazio } from '../ui/basicos';
import { Icone, iconeDaCategoria } from '../ui/Icone';

export function Salas({ aoAbrir }: { aoAbrir: (salaId: number) => void }) {
  const eu = useEu(); const { data: salas = [], isPending } = useSalas(); const { data: chamados = [], isPending: carregando } = useChamados();
  const [busca, setBusca] = useState('');
  const abertosDe = new Map<number, ChamadoResumo[]>();
  for (const c of chamados) if (estaNaFila(c)) abertosDe.set(c.sala.id, [...(abertosDe.get(c.sala.id) ?? []), c]);
  const parou = (s: Sala) => !!abertosDe.get(s.id)?.some((c) => c.prioridade === 'URGENTE');
  // Sem busca, só quem tem chamado em aberto. A busca acha qualquer sala.
  const procura = semAcento(busca.trim());
  const lista = salas
    .filter((s) => s.ativa && (procura ? semAcento(`${s.nome} ${s.local ?? ''}`).includes(procura) : abertosDe.has(s.id)))
    .sort((a, b) => Number(parou(b)) - Number(parou(a)));
  return (
    <section className="painel pagina">
      <header className="pagina-topo">
        <div><h1>Lugares com problema</h1><p>Salas e setores com chamado em aberto. Para achar outro, use a busca.</p></div>
        <div className="busca-curta"><Icone nome="buscar" t={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar sala ou setor" aria-label="Procurar sala ou setor" /></div>
        {eu.perfil === 'ADMIN' && <Botao icone="mais" className="ir-cadastrar" onClick={() => ir('lugares')}>Cadastrar e organizar</Botao>}
      </header>
      {!isPending && !carregando && !lista.length && <Vazio icone={procura ? 'porta' : 'pronto'} titulo={procura ? 'Nada com esse nome' : 'Nenhum lugar com problema'} />}
      {([['SALA', 'Salas'], ['SETOR', 'Setores']] as const).map(([tipo, titulo]) => { const deste = lista.filter((s) => s.tipo === tipo); return deste.length > 0 && <Fragment key={tipo}>
      {deste.length < lista.length && <h2 className="salas-titulo">{titulo}</h2>}
      <ul className="salas">
        {deste.map((s) => {
          const abertos = abertosDe.get(s.id) ?? []; const parada = parou(s);
          return (
            <li key={s.id} className={`sala${parada ? ' sala-parada' : abertos.length ? ' sala-aviso' : ''}`}>
              <div className="sala-topo">
                <div><h2>{s.nome}</h2><p>{s.local}</p></div>
                <Dica texto="Abrir chamado aqui"><BotaoCampainha className="so-icone" aria-label="Abrir chamado aqui" onClick={() => aoAbrir(s.id)} /></Dica>
              </div>
              <div className="sala-chamados">
                {abertos.map((c) => <a key={c.id} href={`#fila-${c.id}`} aria-label={`Chamado ${c.id}, ${c.categoria.nome}`}><Icone nome={iconeDaCategoria(c.categoria.nome)} t={20} peso="duo" /><span>{c.categoria.nome}</span><time dateTime={c.abertoEm}>{haQuanto(c.abertoEm)}</time></a>)}
              </div>
              <p className="sala-estado">{parada ? <><Icone nome="alerta" t={16} />{parado(s.tipo)}</> : abertos.length ? <><Icone nome="porta" t={16} />{s.tipo === 'SALA' ? 'Dá para usar' : 'Dá para trabalhar'}</> : <><Icone nome="pronto" t={16} />Tudo certo</>}</p>
            </li>
          );
        })}
      </ul>
      </Fragment>; })}
    </section>
  );
}
