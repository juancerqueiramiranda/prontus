import { useMemo, useState } from 'react';
import { useMudar, useSalas } from '../consultas';
import { fonte } from '../dados';
import { semAcento, type Sala } from '../dominio';
import { SEM_BLOCO, contarSalas, nomeDoAndar, porLugar } from '../lugares';
import { ir } from '../rota';
import { Botao, BotaoIcone, Campo, Janela, Vazio, avisar } from '../ui/basicos';
import { Icone } from '../ui/Icone';
import { CadastrarSalas, CampoBloco } from './CadastrarSalas';

/** Todas as salas, por bloco e andar. O admin escolhe uma ou várias para mudar ou apagar. */
export function Lugares() {
  const { data = [], isPending } = useSalas(); const [busca, setBusca] = useState(''); const [marcadas, setMarcadas] = useState<ReadonlySet<number>>(new Set());
  const [janela, setJanela] = useState<'criar' | 'mudar' | 'apagar' | null>(null);
  const ativas = useMemo(() => data.filter((s) => s.ativa), [data]); const procura = semAcento(busca.trim());
  const blocos = useMemo(() => porLugar(procura ? ativas.filter((s) => semAcento(`${s.nome} ${s.local ?? ''}`).includes(procura)) : ativas), [ativas, procura]);
  const escolhidas = ativas.filter((s) => marcadas.has(s.id));
  const alternar = (salas: Sala[]) => setMarcadas((antes) => {
    const novas = new Set(antes); const todas = salas.every((s) => novas.has(s.id));
    for (const s of salas) if (todas) novas.delete(s.id); else novas.add(s.id);
    return novas;
  });
  const terminar = () => { setJanela(null); setMarcadas(new Set()); };
  const quantos = new Set(ativas.map((s) => s.bloco?.toLowerCase()).filter(Boolean)).size;
  return (
    <section className="painel pagina lugares">
      <header className="pagina-topo">
        <BotaoIcone icone="voltar" nome="Voltar para salas com problema" onClick={() => ir('salas')} />
        <div className="lugares-titulo"><h1>Todas as salas</h1><p>{contarSalas(ativas.length)}{quantos > 0 && ` em ${quantos} ${quantos === 1 ? 'bloco' : 'blocos'}`}. Toque nas salas para mudar ou apagar.</p></div>
        <div className="busca-curta"><Icone nome="buscar" t={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar sala" aria-label="Procurar sala" /></div>
        <Botao icone="mais" onClick={() => setJanela('criar')}>Cadastrar salas</Botao>
      </header>
      {!isPending && !blocos.length && <Vazio icone="porta" titulo={procura ? 'Nenhuma sala com esse nome' : 'Nenhuma sala cadastrada'}>{procura ? null : 'Cadastre um bloco inteiro de uma vez ou cole a lista de uma planilha.'}</Vazio>}
      {blocos.map((b) => (
        <section key={b.bloco ?? ''} className="bloco">
          <h2>{b.bloco ?? SEM_BLOCO}<span>{contarSalas(b.total)}</span></h2>
          {b.andares.map((a) => {
            const todas = a.salas.every((s) => marcadas.has(s.id));
            return (
              <div key={a.andar ?? ''} className="andar">
                <div className="andar-nome"><h3>{a.andar ?? 'Sem andar'}</h3><button type="button" onClick={() => alternar(a.salas)} aria-label={`${todas ? 'Desmarcar' : 'Marcar'} todas: ${b.bloco ?? SEM_BLOCO}, ${a.andar ?? 'sem andar'}`}>{todas ? 'Desmarcar' : 'Marcar todas'}</button></div>
                <div className="fichas">{a.salas.map((s) => <button key={s.id} type="button" aria-pressed={marcadas.has(s.id)} onClick={() => alternar([s])}>{s.nome}</button>)}</div>
              </div>
            );
          })}
        </section>
      ))}
      {escolhidas.length > 0 && (
        <div className="escolhidas" role="region" aria-label="Salas marcadas">
          <strong aria-live="polite">{escolhidas.length === 1 ? escolhidas[0]!.nome : `${contarSalas(escolhidas.length)} marcadas`}</strong>
          <Botao tipo="suave" onClick={() => setJanela('mudar')}>{escolhidas.length === 1 ? 'Mudar nome ou lugar' : 'Mudar de lugar'}</Botao>
          <Botao tipo="suave" onClick={() => setJanela('apagar')}>Apagar</Botao>
          <BotaoIcone icone="x" nome="Desmarcar tudo" lado="top" onClick={() => setMarcadas(new Set())} />
        </div>
      )}
      {janela === 'criar' && <CadastrarSalas aoFechar={() => setJanela(null)} />}
      {janela === 'mudar' && <Mudar salas={escolhidas} aoFechar={() => setJanela(null)} aoTerminar={terminar} />}
      {janela === 'apagar' && <Apagar salas={escolhidas} aoFechar={() => setJanela(null)} aoTerminar={terminar} />}
    </section>
  );
}

interface JanelaProps { salas: Sala[]; aoFechar: () => void; aoTerminar: () => void }
const igualEmTodas = (salas: Sala[], parte: 'bloco' | 'andar') => (salas.every((s) => s[parte] === salas[0]?.[parte]) ? salas[0]?.[parte] ?? '' : '');

function Mudar({ salas, aoFechar, aoTerminar }: JanelaProps) {
  const uma = salas.length === 1; const [nome, setNome] = useState(salas[0]?.nome ?? '');
  const [bloco, setBloco] = useState(() => igualEmTodas(salas, 'bloco')); const [andar, setAndar] = useState(() => igualEmTodas(salas, 'andar'));
  const mudar = useMudar(() => fonte.mudarSalas(salas.map((s) => s.id), { ...(uma ? { nome: nome.trim() } : {}), bloco: bloco.trim(), andar: nomeDoAndar(andar) }), () => { avisar(uma ? `${nome.trim()} mudou.` : `${contarSalas(salas.length)} mudaram de lugar.`); aoTerminar(); });
  return (
    <Janela aberta titulo={uma ? 'Mudar sala' : `Mudar ${contarSalas(salas.length)}`} aoFechar={aoFechar}>
      <form className="janela-corpo" onSubmit={(e) => { e.preventDefault(); mudar.mutate(undefined); }}>
        {!uma && <p>Todas vão para este bloco e andar. Os nomes não mudam.</p>}
        {uma && <Campo rotulo="Nome da sala" icone="porta" maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} />}
        <CampoBloco valor={bloco} aoMudar={setBloco} />
        <Campo rotulo="Andar" maxLength={30} value={andar} onChange={(e) => setAndar(e.target.value)} />
        <div className="janela-pe"><Botao tipo="suave" onClick={aoFechar}>Voltar</Botao><Botao type="submit" disabled={(uma && !nome.trim()) || mudar.isPending}>Salvar</Botao></div>
      </form>
    </Janela>
  );
}

function Apagar({ salas, aoFechar, aoTerminar }: JanelaProps) {
  const apagar = useMudar(() => fonte.apagarSalas(salas.map((s) => s.id)), () => { avisar(`${contarSalas(salas.length)} ${salas.length === 1 ? 'apagada' : 'apagadas'}.`); aoTerminar(); });
  const nomes = salas.slice(0, 5).map((s) => s.nome).join(', ') + (salas.length > 5 ? ` e mais ${salas.length - 5}` : '');
  return (
    <Janela aberta titulo={salas.length === 1 ? `Apagar ${salas[0]!.nome}?` : `Apagar ${contarSalas(salas.length)}?`} aoFechar={aoFechar}>
      <div className="janela-corpo">
        {salas.length > 1 && <p>{nomes}.</p>}
        <p>Elas somem das listas. O histórico dos chamados antigos continua guardado.</p>
        <div className="janela-pe"><Botao tipo="suave" onClick={aoFechar}>Voltar</Botao><Botao className="botao-apagar" disabled={apagar.isPending} onClick={() => apagar.mutate(undefined)}>Apagar</Botao></div>
      </div>
    </Janela>
  );
}
