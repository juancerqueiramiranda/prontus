import { useMemo, useState } from 'react';
import { useChamados, useEu } from '../consultas';
import { NOME_STATUS, SITUACOES, ehDaTI, estaNaFila, haQuanto, nomeDoDia, ordemDaFila, situacaoDe, type ChamadoResumo, type Situacao } from '../dominio';
import { ir } from '../rota';
import { Avatar, Botao, BotaoIcone, ICONE_STATUS, Vazio, useAtalhos } from '../ui/basicos';
import { Capsulas, type Opcao } from '../ui/Gota';
import { Icone, iconeDaCategoria } from '../ui/Icone';
import { Detalhe } from './Detalhe';

type Aba = 'fila' | 'meus' | 'prontos' | 'antigos';
const recentes = (a: ChamadoResumo, b: ChamadoResumo) => (b.encerradoEm ?? b.abertoEm).localeCompare(a.encerradoEm ?? a.abertoEm);

export function Fila({ id, aoAbrir, aoBuscar }: { id: number | null; aoAbrir: () => void; aoBuscar: () => void }) {
  const eu = useEu(); const ti = ehDaTI(eu);
  const { data: todos = [], isPending } = useChamados();
  const [aba, setAba] = useState<Aba>('fila');

  const abas = useMemo(() => {
    const fim = (c: ChamadoResumo) => c.status === 'ENCERRADO' || c.status === 'CANCELADO';
    return {
      fila: todos.filter((c) => (ti ? estaNaFila(c) : !fim(c))).sort((a, b) => (ti ? ordemDaFila(a, b) : Number(b.status === 'PRONTO') - Number(a.status === 'PRONTO') || b.abertoEm.localeCompare(a.abertoEm))),
      meus: todos.filter((c) => estaNaFila(c) && c.tecnico?.id === eu.id).sort(ordemDaFila),
      prontos: todos.filter((c) => c.status === 'PRONTO').sort(recentes),
      antigos: todos.filter(fim).sort(recentes),
    } satisfies Record<Aba, ChamadoResumo[]>;
  }, [todos, ti, eu.id]);

  const opcoes: Opcao<Aba>[] = ti
    ? [{ valor: 'fila', rotulo: 'Fila', contagem: abas.fila.length }, { valor: 'meus', rotulo: 'Meus', contagem: abas.meus.length }, { valor: 'prontos', rotulo: 'Prontos', contagem: abas.prontos.length }, { valor: 'antigos', rotulo: 'Antigos' }]
    : [{ valor: 'fila', rotulo: 'Em aberto', contagem: abas.fila.length }, { valor: 'antigos', rotulo: 'Resolvidos', contagem: abas.antigos.length }];
  const lista = abas[aba];
  // Parado é onde não dá para usar, mesmo que a TI tenha marcado para outro dia.
  const parados = new Set(abas.fila.filter((c) => !c.salaUtilizavel).map((c) => c.sala.id)).size;

  const andar = (passo: number) => {
    if (!lista.length) return;
    const i = lista.findIndex((c) => c.id === id);
    ir('fila', lista[i < 0 ? 0 : Math.min(lista.length - 1, Math.max(0, i + passo))]!.id);
  };
  useAtalhos({ j: () => andar(1), arrowdown: () => andar(1), k: () => andar(-1), arrowup: () => andar(-1), n: aoAbrir });

  const grupos: [(typeof SITUACOES)[number] | null, ChamadoResumo[]][] = ti && (aba === 'fila' || aba === 'meus')
    ? SITUACOES.map((s) => [s, lista.filter((c) => situacaoDe(c) === s.valor)] as [(typeof SITUACOES)[number], ChamadoResumo[]]).filter(([, l]) => l.length > 0)
    : [[null, lista]];

  return (
    <div className={`tela-fila${id ? ' com-chamado' : ''}`}>
      <section className="painel lista" aria-label="Chamados">
        <header className="lista-topo">
          <div><h1>{ti ? 'Chamados' : 'Meus chamados'}</h1>{ti && <p className={parados ? 'tem-parada' : ''}>{parados ? `${parados} ${parados === 1 ? 'lugar parado' : 'lugares parados'} agora` : 'Nada parado agora'}</p>}</div>
          {/* No computador, buscar e abrir ficam no menu lateral. Estes dois só aparecem no celular. */}
          <div className="so-celular"><BotaoIcone icone="buscar" nome="Buscar" onClick={aoBuscar} />{ti && <Botao icone="mais" onClick={aoAbrir}>Novo</Botao>}</div>
        </header>
        <Capsulas opcoes={opcoes} valor={aba} aoMudar={setAba} nome="Quais chamados mostrar" papel="tablist" className="cheia" />
        <div className="lista-rolagem">
          {isPending ? <div className="esqueleto">{[0, 1, 2, 3].map((i) => <i key={i} />)}</div>
            : !lista.length ? (
              <Vazio icone={aba === 'fila' ? 'campainha' : 'pronto'} titulo={aba === 'fila' ? (ti ? 'Fila vazia' : 'Nada em aberto') : 'Nada por aqui'}>
                {aba === 'fila' ? (ti ? 'Quando alguém tocar a campainha, o chamado aparece aqui.' : 'Se algo der problema, abra um chamado.') : aba === 'meus' ? 'Assuma um chamado da fila para ele vir para cá.' : null}
              </Vazio>
            ) : grupos.map(([g, itens]) => (
              <div key={g?.valor ?? 'todos'} className="grupo">
                {g && <h2 className={`grupo-${g.valor}`}>{g.grupo}</h2>}
                <ul>{itens.map((c) => <Linha key={c.id} c={c} marcado={c.id === id} ti={ti} {...(g ? { situacao: g.valor } : {})} />)}</ul>
              </div>
            ))}
        </div>
      </section>
      {id ? <Detalhe key={id} id={id} /> : (
        <section className="painel sem-chamado"><Vazio icone="campainha" titulo="Escolha um chamado">{ti ? 'Use J e K para andar pela fila sem o mouse.' : 'Toque em um chamado para ver como ele está.'}</Vazio></section>
      )}
    </div>
  );
}

function Linha({ c, marcado, ti, situacao }: { c: ChamadoResumo; marcado: boolean; ti: boolean; situacao?: Situacao }) {
  const tom = c.status === 'PRONTO' ? 'pronto' : c.status === 'ENCERRADO' || c.status === 'CANCELADO' ? 'fim' : c.prioridade === 'URGENTE' ? 'urgente' : 'normal';
  return (
    <li>
      <a href={`#fila-${c.id}`} className={`linha${marcado ? ' marcada' : ''}`} aria-current={marcado || undefined}>
        <span className={`peca peca-${tom}`}><Icone nome={iconeDaCategoria(c.categoria.nome)} t={22} peso="duo" /></span>
        <span className="linha-texto"><strong>{c.sala.nome}<em>{c.categoria.nome}{c.sala.local && `, ${c.sala.local}`}</em></strong><span>{c.descricao}</span></span>
        <span className="linha-lado">{c.prazo && (situacao === 'DEPOIS' || situacao === 'ATRASADO') ? <time className={`prazo-${situacao}`} dateTime={c.prazo}>{nomeDoDia(c.prazo)}</time> : <time dateTime={c.abertoEm}>{haQuanto(c.status === 'ENCERRADO' && c.encerradoEm ? c.encerradoEm : c.abertoEm)}</time>}
          <span>{ti && c.tecnico && <Avatar pessoa={c.tecnico} t={20} dica={false} />}<i className={`sit-${c.status}`} role="img" aria-label={NOME_STATUS[c.status]} title={NOME_STATUS[c.status]}><Icone nome={ICONE_STATUS[c.status]} t={18} /></i></span></span>
      </a>
    </li>
  );
}
