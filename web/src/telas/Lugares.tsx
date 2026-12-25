import { useMemo, useState } from 'react';
import { useMudar, useSalas } from '../consultas';
import { fonte } from '../dados';
import { semAcento, type Sala, type TipoDeLugar } from '../dominio';
import { SEM_BLOCO, contar, nomeDoAndar, palavras, porLugar } from '../lugares';
import { ir } from '../rota';
import { Botao, BotaoIcone, Campo, Janela, Vazio, avisar } from '../ui/basicos';
import { Capsulas } from '../ui/Gota';
import { Icone } from '../ui/Icone';
import { CadastrarSalas, CampoBloco } from './CadastrarSalas';

/** Todas as salas e setores, por bloco e andar. O admin escolhe uma ou várias para mudar ou apagar. */
export function Lugares() {
  const { data = [], isPending } = useSalas(); const [busca, setBusca] = useState(''); const [marcadas, setMarcadas] = useState<ReadonlySet<number>>(new Set());
  const [janela, setJanela] = useState<'criar' | 'mudar' | 'apagar' | null>(null);
  const [aba, setAba] = useState<TipoDeLugar | null>(null); const todas = data.filter((s) => s.ativa); const nSalas = todas.filter((s) => s.tipo === 'SALA').length;
  // Abre onde já tem coisa cadastrada: na empresa que só usa setores, direto neles.
  const tipo = aba ?? (nSalas || !todas.length ? 'SALA' : 'SETOR'); const p = palavras(tipo);
  const ativas = useMemo(() => data.filter((s) => s.ativa && s.tipo === tipo), [data, tipo]); const procura = semAcento(busca.trim());
  const blocos = useMemo(() => porLugar(procura ? ativas.filter((s) => semAcento(`${s.nome} ${s.local ?? ''}`).includes(procura)) : ativas), [ativas, procura]);
  const escolhidas = ativas.filter((s) => marcadas.has(s.id));
  const alternar = (salas: Sala[]) => setMarcadas((antes) => {
    const novas = new Set(antes); const todas = salas.every((s) => novas.has(s.id));
    for (const s of salas) if (todas) novas.delete(s.id); else novas.add(s.id);
    return novas;
  });
  const verTipo = (t: TipoDeLugar) => { setAba(t); setMarcadas(new Set()); };
  const terminar = () => { setJanela(null); setMarcadas(new Set()); };
  const quantos = new Set(ativas.map((s) => s.bloco?.toLowerCase()).filter(Boolean)).size;
  return (
    <section className="painel pagina lugares">
      <header className="pagina-topo">
        <BotaoIcone icone="voltar" nome="Voltar para lugares com problema" onClick={() => ir('salas')} />
        <div className="lugares-titulo"><h1>Salas e setores</h1><p>{contar(ativas.length, tipo)}{quantos > 0 && ` em ${quantos} ${quantos === 1 ? 'bloco' : 'blocos'}`}. Toque para mudar ou apagar.</p></div>
        <div className="busca-curta"><Icone nome="buscar" t={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={`Procurar ${p.um}`} aria-label={`Procurar ${p.um}`} /></div>
        <Botao icone="mais" onClick={() => setJanela('criar')}>Cadastrar</Botao>
      </header>
      <div className="lugares-abas"><Capsulas<TipoDeLugar> papel="tablist" nome="Salas ou setores" valor={tipo} aoMudar={verTipo} opcoes={[{ valor: 'SALA', rotulo: 'Salas', contagem: nSalas }, { valor: 'SETOR', rotulo: 'Setores', contagem: todas.length - nSalas }]} /></div>
      {!isPending && !blocos.length && <Vazio icone="porta" titulo={procura ? 'Nada com esse nome' : tipo === 'SALA' ? 'Nenhuma sala cadastrada' : 'Nenhum setor cadastrado'}>{procura ? null : tipo === 'SALA' ? 'Cadastre um bloco inteiro de uma vez ou cole a lista de uma planilha.' : 'Escreva um por linha, como Financeiro, RH e Compras, e crie todos de uma vez.'}</Vazio>}
      {blocos.map((b) => (
        <section key={b.bloco ?? ''} className="bloco">
          {(b.bloco || blocos.length > 1) && <h2>{b.bloco ?? SEM_BLOCO}<span>{contar(b.total, tipo)}</span></h2>}
          {b.andares.map((a) => {
            const cheio = a.salas.every((s) => marcadas.has(s.id));
            return (
              <div key={a.andar ?? ''} className="andar">
                <div className="andar-nome">{(a.andar || b.andares.length > 1) && <h3>{a.andar ?? 'Sem andar'}</h3>}<button type="button" onClick={() => alternar(a.salas)} aria-label={`${cheio ? 'Desmarcar' : 'Marcar'} tod${p.o}s: ${b.bloco ?? SEM_BLOCO}, ${a.andar ?? 'sem andar'}`}>{cheio ? 'Desmarcar' : `Marcar tod${p.o}s`}</button></div>
                <div className="fichas">{a.salas.map((s) => <button key={s.id} type="button" aria-pressed={marcadas.has(s.id)} onClick={() => alternar([s])}>{s.nome}</button>)}</div>
              </div>
            );
          })}
        </section>
      ))}
      {escolhidas.length > 0 && (
        <div className="escolhidas" role="region" aria-label="Marcados">
          <strong aria-live="polite">{escolhidas.length === 1 ? escolhidas[0]!.nome : `${contar(escolhidas.length, tipo)} marcad${p.o}s`}</strong>
          <Botao tipo="suave" onClick={() => setJanela('mudar')}>{escolhidas.length === 1 ? 'Mudar nome ou lugar' : 'Mudar de lugar'}</Botao>
          <Botao tipo="suave" onClick={() => setJanela('apagar')}>Apagar</Botao>
          <BotaoIcone icone="x" nome="Desmarcar tudo" lado="top" onClick={() => setMarcadas(new Set())} />
        </div>
      )}
      {janela === 'criar' && <CadastrarSalas tipoInicial={tipo} aoFechar={() => setJanela(null)} aoCriar={(t) => { setJanela(null); verTipo(t); }} />}
      {janela === 'mudar' && <Mudar salas={escolhidas} aoFechar={() => setJanela(null)} aoTerminar={terminar} />}
      {janela === 'apagar' && <Apagar salas={escolhidas} aoFechar={() => setJanela(null)} aoTerminar={terminar} />}
    </section>
  );
}

interface JanelaProps { salas: Sala[]; aoFechar: () => void; aoTerminar: () => void }
const igualEmTodas = (salas: Sala[], parte: 'bloco' | 'andar') => (salas.every((s) => s[parte] === salas[0]?.[parte]) ? salas[0]?.[parte] ?? '' : '');

function Mudar({ salas, aoFechar, aoTerminar }: JanelaProps) {
  const uma = salas.length === 1; const [tipo, setTipo] = useState<TipoDeLugar>(salas[0]?.tipo ?? 'SALA'); const eram = salas[0]?.tipo ?? 'SALA'; const [nome, setNome] = useState(salas[0]?.nome ?? '');
  const [bloco, setBloco] = useState(() => igualEmTodas(salas, 'bloco')); const [andar, setAndar] = useState(() => igualEmTodas(salas, 'andar'));
  const mudar = useMudar(() => fonte.mudarSalas(salas.map((s) => s.id), { tipo, ...(uma ? { nome: nome.trim() } : {}), bloco: bloco.trim(), andar: nomeDoAndar(andar) }), () => { avisar(uma ? `${nome.trim()} mudou.` : `${contar(salas.length, eram)} mudaram.`); aoTerminar(); });
  return (
    <Janela aberta titulo={uma ? `Mudar ${palavras(eram).um}` : `Mudar ${contar(salas.length, eram)}`} aoFechar={aoFechar}>
      <form className="janela-corpo" onSubmit={(e) => { e.preventDefault(); mudar.mutate(undefined); }}>
        {!uma && <p>Tudo vai para este bloco e andar. Os nomes não mudam.</p>}
        {uma && <Campo rotulo="Nome" icone="porta" maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} />}
        <CampoBloco valor={bloco} aoMudar={setBloco} />
        <Campo rotulo="Andar" maxLength={30} value={andar} onChange={(e) => setAndar(e.target.value)} />
        <Capsulas<TipoDeLugar> nome="Tipo" valor={tipo} aoMudar={setTipo} opcoes={[{ valor: 'SALA', rotulo: 'É sala' }, { valor: 'SETOR', rotulo: 'É setor' }]} className="cheia" />
        <div className="janela-pe"><Botao tipo="suave" onClick={aoFechar}>Voltar</Botao><Botao type="submit" disabled={(uma && !nome.trim()) || mudar.isPending}>Salvar</Botao></div>
      </form>
    </Janela>
  );
}

function Apagar({ salas, aoFechar, aoTerminar }: JanelaProps) {
  const tipo = salas[0]?.tipo ?? 'SALA'; const { o } = palavras(tipo);
  const apagar = useMudar(() => fonte.apagarSalas(salas.map((s) => s.id)), () => { avisar(`${contar(salas.length, tipo)} apagad${o}${salas.length === 1 ? '' : 's'}.`); aoTerminar(); });
  const nomes = salas.slice(0, 5).map((s) => s.nome).join(', ') + (salas.length > 5 ? ` e mais ${salas.length - 5}` : '');
  return (
    <Janela aberta titulo={salas.length === 1 ? `Apagar ${salas[0]!.nome}?` : `Apagar ${contar(salas.length, tipo)}?`} aoFechar={aoFechar}>
      <div className="janela-corpo">
        {salas.length > 1 && <p>{nomes}.</p>}
        <p>{salas.length === 1 ? 'Some das listas.' : 'Somem das listas.'} O histórico dos chamados antigos continua guardado.</p>
        <div className="janela-pe"><Botao tipo="suave" onClick={aoFechar}>Voltar</Botao><Botao className="botao-apagar" disabled={apagar.isPending} onClick={() => apagar.mutate(undefined)}>Apagar</Botao></div>
      </div>
    </Janela>
  );
}
