import qrcode from 'qrcode-generator';
import { useMemo, useState } from 'react';
import { useChamados, useEu, useMudar, useSalas } from '../consultas';
import { fonte } from '../dados';
import { estaNaFila, haQuanto, semAcento, type ChamadoResumo, type Sala } from '../dominio';
import { enderecoDe } from '../rota';
import { Botao, BotaoIcone, Campo, Dica, Janela, Vazio, avisar } from '../ui/basicos';
import { Campainha, Icone, iconeDaCategoria } from '../ui/Icone';

export function Salas({ aoAbrir }: { aoAbrir: (salaId: number) => void }) {
  const eu = useEu(); const { data: salas = [], isPending } = useSalas(); const { data: chamados = [], isPending: carregando } = useChamados();
  const [qr, setQr] = useState<Sala | null>(null); const [nova, setNova] = useState(false); const [busca, setBusca] = useState('');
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
              <div className="sala-porta"><Icone nome="porta" t={108} /></div>
              <div className="sala-texto"><h2>{s.nome}</h2><p>{s.local}</p></div>
              <div className="sala-chamados">
                {abertos.length ? abertos.map((c) => <Dica key={c.id} texto={`${c.categoria.nome}, há ${haQuanto(c.abertoEm)}`}><a href={`#fila-${c.id}`} aria-label={`Chamado ${c.id}, ${c.categoria.nome}`}><Icone nome={iconeDaCategoria(c.categoria.nome)} t={20} /></a></Dica>) : <span><Icone nome="pronto" t={18} />Tudo certo</span>}
              </div>
              <div className="sala-acoes"><BotaoIcone icone="qr" nome="QR Code da porta" onClick={() => setQr(s)} /><BotaoIcone icone="campainha" nome="Abrir chamado aqui" onClick={() => aoAbrir(s.id)} /></div>
            </li>
          );
        })}
      </ul>
      {qr && <Placa sala={qr} aoFechar={() => setQr(null)} />}
      {nova && <NovaSala aoFechar={() => setNova(false)} />}
    </section>
  );
}

function Placa({ sala, aoFechar }: { sala: Sala; aoFechar: () => void }) {
  const endereco = enderecoDe('novo', sala.id);
  const { caminho, lado } = useMemo(() => {
    const q = qrcode(0, 'M'); q.addData(endereco); q.make(); const n = q.getModuleCount(); let d = '';
    for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    return { caminho: d, lado: n };
  }, [endereco]);
  return (
    <Janela aberta titulo="Placa da porta" aoFechar={aoFechar}>
      <div className="janela-corpo">
        <div className="placa">
          <div><Campainha t={46} /><span>prontus</span></div>
          <svg viewBox={`-2 -2 ${lado + 4} ${lado + 4}`} role="img" aria-label={`QR Code para abrir chamado em ${sala.nome}`} shapeRendering="crispEdges"><path d={caminho} fill="currentColor" /></svg>
          <h3>{sala.nome}</h3><p>Deu problema aqui? Aponte a câmera.</p>
        </div>
        <div className="janela-pe"><Botao tipo="suave" icone="link" onClick={() => navigator.clipboard.writeText(endereco).then(() => avisar('Link copiado.'), () => avisar('O navegador não deixou copiar.', 'ruim'))}>Copiar link</Botao>{self === top && <Botao icone="impressora" onClick={() => print()}>Imprimir</Botao>}</div>
      </div>
    </Janela>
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
