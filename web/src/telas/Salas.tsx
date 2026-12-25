import { useState } from 'react';
import { useChamados, useEu, useMudar, useSalas } from '../consultas';
import { fonte } from '../dados';
import { estaNaFila, haQuanto, semAcento, type ChamadoResumo, type Sala } from '../dominio';
import { Botao, BotaoCampainha, Campo, Dica, Janela, Vazio, avisar } from '../ui/basicos';
import { Icone, iconeDaCategoria } from '../ui/Icone';

export function Salas({ aoAbrir }: { aoAbrir: (salaId: number) => void }) {
  const eu = useEu(); const { data: salas = [], isPending } = useSalas(); const { data: chamados = [], isPending: carregando } = useChamados();
  const [nova, setNova] = useState(false); const [busca, setBusca] = useState('');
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
        <div><h1>Salas com problema</h1><p>Só aparecem as salas com chamado em aberto. Para achar outra, use a busca.</p></div>
        <div className="busca-curta"><Icone nome="buscar" t={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar sala" aria-label="Procurar sala" /></div>
        {eu.perfil === 'ADMIN' && <Botao icone="mais" onClick={() => setNova(true)}>Nova sala</Botao>}
      </header>
      {!isPending && !carregando && !lista.length && <Vazio icone={procura ? 'porta' : 'pronto'} titulo={procura ? 'Nenhuma sala com esse nome' : 'Nenhuma sala com problema'} />}
      <ul className="salas">
        {lista.map((s) => {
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
              <p className="sala-estado">{parada ? <><Icone nome="alerta" t={16} />Sala parada</> : abertos.length ? <><Icone nome="porta" t={16} />Dá para usar</> : <><Icone nome="pronto" t={16} />Tudo certo</>}</p>
            </li>
          );
        })}
      </ul>
      {nova && <NovaSala aoFechar={() => setNova(false)} />}
    </section>
  );
}

function NovaSala({ aoFechar }: { aoFechar: () => void }) {
  const [nome, setNome] = useState(''); const [local, setLocal] = useState('');
  const criar = useMudar(() => fonte.criarSala(nome, local), () => { avisar(`${nome.trim()} criada.`); aoFechar(); });
  return (
    <Janela aberta titulo="Nova sala" aoFechar={aoFechar}>
      <form className="janela-corpo" onSubmit={(e) => { e.preventDefault(); criar.mutate(undefined); }}>
        <Campo rotulo="Nome da sala" icone="porta" autoFocus maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} />
        <Campo rotulo="Bloco ou andar" maxLength={80} value={local} onChange={(e) => setLocal(e.target.value)} />
        <div className="janela-pe"><Botao tipo="suave" onClick={aoFechar}>Voltar</Botao><Botao type="submit" disabled={!nome.trim() || criar.isPending}>Criar sala</Botao></div>
      </form>
    </Janela>
  );
}
