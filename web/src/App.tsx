import { Menu } from '@base-ui/react/menu';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Sessao, useChamados } from './consultas';
import { fonte, recomecarDemo } from './dados';
import { NOME_PERFIL, ehDaTI, type Usuario } from './dominio';
import { ir, useRota, type Tela } from './rota';
import { mudarSom, somLigado, tocarCampainha } from './som';
import { Comando } from './telas/Comando';
import { Entrar } from './telas/Entrar';
import { Fila } from './telas/Fila';
import { NovoChamado } from './telas/NovoChamado';
import { Pessoas } from './telas/Pessoas';
import { Relatorios } from './telas/Relatorios';
import { Ronda } from './telas/Ronda';
import { Salas } from './telas/Salas';
import { TrocarSenha } from './telas/TrocarSenha';
import { useTema, type Tema } from './tema';
import { Avatar, Botao, BotaoIcone, Dica, Janela, Recados, useAtalhos } from './ui/basicos';
import { Capsulas, Gota } from './ui/Gota';
import { Campainha, Icone, type NomeIcone } from './ui/Icone';

export function App() {
  const { data: eu, isPending, isError, refetch } = useQuery({ queryKey: ['eu'], queryFn: fonte.eu, retry: false });
  if (isPending) return <div className="abrindo"><Campainha t={64} /></div>;
  if (isError) return <div className="abrindo"><Campainha t={64} /><p>Não consegui falar com o servidor.</p><Botao onClick={() => void refetch()}>Tentar de novo</Botao></div>;
  return <>{eu ? <Sessao.Provider value={eu}><Casa eu={eu} /></Sessao.Provider> : <Entrar />}<Recados /></>;
}

interface Item { tela: Tela; nome: string; curto: string; icone: NomeIcone }
const menuDe = (eu: Usuario): Item[] => [
  { tela: 'fila', nome: ehDaTI(eu) ? 'Chamados' : 'Meus chamados', curto: 'Chamados', icone: 'fila' },
  ...(ehDaTI(eu) ? [{ tela: 'ronda', nome: 'Ronda', curto: 'Ronda', icone: 'ronda' }, { tela: 'salas', nome: 'Salas', curto: 'Salas', icone: 'porta' }] as Item[] : []),
  ...(eu.perfil === 'ADMIN' ? [{ tela: 'relatorios', nome: 'Relatórios', curto: 'Relatórios', icone: 'barras' }, { tela: 'pessoas', nome: 'Pessoas', curto: 'Pessoas', icone: 'pessoas' }] as Item[] : []),
];

function Casa({ eu }: { eu: Usuario }) {
  const rota = useRota(); const qc = useQueryClient(); const itens = useMemo(() => menuDe(eu), [eu]);
  const [novo, setNovo] = useState<{ sala: number | null } | null>(null); const [comando, setComando] = useState(false); const [atalhos, setAtalhos] = useState(false);
  const { data: chamados = [] } = useChamados();
  const abrir = useCallback((sala?: number) => setNovo({ sala: sala ?? null }), []);
  const permitida = itens.some((i) => i.tela === rota.tela); const tela: Tela = permitida ? rota.tela : 'fila';

  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setComando(true); } };
    const pedido = () => abrir(); // atalho global do programa instalado
    addEventListener('keydown', ouvir); addEventListener('prontus:novo', pedido);
    return () => { removeEventListener('keydown', ouvir); removeEventListener('prontus:novo', pedido); };
  }, [abrir]);
  useAtalhos({ '?': () => setAtalhos(true), n: () => abrir(), ...Object.fromEntries(itens.map((i, n) => [String(n + 1), () => ir(i.tela)])) });

  const sair = async () => { await fonte.sair(); qc.clear(); location.hash = ''; await qc.invalidateQueries(); };
  const espera = ehDaTI(eu) ? chamados.filter((c) => c.status === 'ABERTO').length : chamados.filter((c) => c.status === 'PRONTO').length;
  const acoes = useMemo(() => [
    { chave: 'novo', icone: 'mais' as const, texto: 'Abrir um chamado', lado: 'N', fazer: () => abrir() },
    ...itens.map((i, n) => ({ chave: i.tela, icone: i.icone, texto: `Ir para ${i.nome.toLowerCase()}`, lado: String(n + 1), fazer: () => ir(i.tela) })),
    { chave: 'atalhos', icone: 'teclado' as const, texto: 'Ver atalhos do teclado', lado: '?', fazer: () => setAtalhos(true) },
  ], [itens, abrir]);

  return (
    <div className={`casa${tela === 'fila' && rota.id ? ' lendo' : ''}`}>
      <aside className="trilha">
        <Dica texto="Abrir um chamado" tecla="N" lado="right"><button type="button" className="trilha-sino" aria-label="Abrir um chamado" onClick={() => abrir()}><Campainha t={34} /></button></Dica>
        <Gota ativo={tela} eixo="y" className="trilha-menu" role="navigation" aria-label="Menu">
          {itens.map((i, n) => (
            <Dica key={i.tela} texto={i.nome} tecla={String(n + 1)} lado="right">
              <a href={`#${i.tela}`} data-gota={i.tela} aria-label={i.nome} aria-current={i.tela === tela ? 'page' : undefined}><Icone nome={i.icone} t={24} />{i.tela === 'fila' && espera > 0 && <b>{espera}</b>}</a>
            </Dica>
          ))}
        </Gota>
        <div className="trilha-pe"><BotaoIcone icone="buscar" nome="Buscar" tecla="Ctrl K" lado="right" onClick={() => setComando(true)} /><Conta eu={eu} aoSair={sair} aoAtalhos={() => setAtalhos(true)} /></div>
      </aside>

      <main className="palco" key={tela}>
        {tela === 'fila' && <Fila id={rota.id} aoAbrir={() => abrir()} aoBuscar={() => setComando(true)} />}
        {tela === 'salas' && <Salas aoAbrir={abrir} />}
        {tela === 'ronda' && <Ronda aoAbrir={abrir} />}
        {tela === 'relatorios' && <Relatorios />}
        {tela === 'pessoas' && <Pessoas />}
      </main>

      <nav className="barra" aria-label="Menu">
        {itens.length === 1 ? <Botao grande icone="campainha" className="barra-novo" onClick={() => abrir()}>Abrir chamado</Botao> : (
        <Gota ativo={tela} className="barra-menu">
          {itens.map((i) => <a key={i.tela} href={`#${i.tela}`} data-gota={i.tela} aria-current={i.tela === tela ? 'page' : undefined}><Icone nome={i.icone} t={23} /><span>{i.curto}</span>{i.tela === 'fila' && espera > 0 && <b>{espera}</b>}</a>)}
        </Gota>
        )}
        <Conta eu={eu} aoSair={sair} aoAtalhos={() => setAtalhos(true)} />
      </nav>

      {novo && <NovoChamado salaInicial={novo.sala} aoFechar={() => setNovo(null)} />}
      {comando && <Comando aoFechar={() => setComando(false)} aoAbrir={abrir} acoes={acoes} />}
      {atalhos && <Atalhos ti={ehDaTI(eu)} aoFechar={() => setAtalhos(false)} />}
    </div>
  );
}

function Conta({ eu, aoSair, aoAtalhos }: { eu: Usuario; aoSair: () => void; aoAtalhos: () => void }) {
  const [tema, setTema] = useTema(); const [som, setSom] = useState(somLigado()); const [senha, setSenha] = useState(false); const qc = useQueryClient();
  return (
    <>
    <Menu.Root>
      <Dica texto="Sua conta" lado="right"><Menu.Trigger className="conta" aria-label="Sua conta"><Avatar pessoa={eu} t={42} dica={false} /></Menu.Trigger></Dica>
      <Menu.Portal><Menu.Positioner sideOffset={12} side="top" align="start" className="menu-lugar"><Menu.Popup className="menu menu-conta">
        <div className="menu-quem"><strong>{eu.nome}</strong><span>{NOME_PERFIL[eu.perfil]}</span></div>
        <div className="menu-tema"><Capsulas<Tema> nome="Aparência" valor={tema} aoMudar={setTema} opcoes={[{ valor: 'auto', rotulo: 'Auto', icone: 'aparelho' }, { valor: 'claro', rotulo: 'Claro', icone: 'sol' }, { valor: 'escuro', rotulo: 'Escuro', icone: 'lua' }]} className="cheia" /></div>
        <Menu.Item className="menu-item" closeOnClick={false} onClick={() => { mudarSom(!som); setSom(!som); if (!som) tocarCampainha(); }}><Icone nome={som ? 'som' : 'mudo'} t={19} />{som ? 'Som da campainha ligado' : 'Som da campainha desligado'}</Menu.Item>
        <Menu.Item className="menu-item" onClick={aoAtalhos}><Icone nome="teclado" t={19} />Atalhos do teclado</Menu.Item>
        {fonte.demonstracao && <Menu.Item className="menu-item" onClick={() => { recomecarDemo(); void qc.invalidateQueries(); ir('fila'); }}><Icone nome="reabrir" t={19} />Recomeçar demonstração</Menu.Item>}
        {!fonte.demonstracao && <Menu.Item className="menu-item" onClick={() => setSenha(true)}><Icone nome="cadeado" t={19} />Trocar senha</Menu.Item>}
        <Menu.Item className="menu-item" onClick={aoSair}><Icone nome="sair" t={19} />Sair</Menu.Item>
      </Menu.Popup></Menu.Positioner></Menu.Portal>
    </Menu.Root>
    {senha && <TrocarSenha aoFechar={() => setSenha(false)} />}
    </>
  );
}

function Atalhos({ ti, aoFechar }: { ti: boolean; aoFechar: () => void }) {
  const lista: [string, string][] = [['Ctrl K', 'Buscar'], ['N', 'Abrir um chamado'], ['J / K', 'Próximo e anterior'], ...(ti ? [['A', 'Assumir'], ['P', 'Marcar como pronto'], ['E', 'Deixar aguardando']] as [string, string][] : []), ['R', 'Escrever mensagem'], ['Esc', 'Fechar o chamado'], ['1 a 5', 'Trocar de tela']];
  return <Janela aberta titulo="Atalhos do teclado" aoFechar={aoFechar}><dl className="atalhos">{lista.map(([k, n]) => <div key={k}><dt>{n}</dt><dd><kbd>{k}</kbd></dd></div>)}</dl></Janela>;
}
