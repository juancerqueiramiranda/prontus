import { Menu } from '@base-ui/react/menu';
import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useChamado, useEu, useMudar } from '../consultas';
import { fonte } from '../dados';
import {
  LIMITE_REPETIDO, NOME_PRIORIDADE, NOME_STATUS, acoesPossiveis, dataHora, ehDaTI, haQuanto, primeiroNome, repeticoes,
  type Acao, type Chamado, type Comentario, type Evento, type Prioridade, type Status,
} from '../dominio';
import { enderecoDe, ir } from '../rota';
import { tocarCampainha } from '../som';
import { Avatar, Botao, BotaoIcone, Dica, ICONE_STATUS, Janela, Vazio, avisar, useAtalhos } from '../ui/basicos';
import { Capsulas } from '../ui/Gota';
import { Icone, iconeDaCategoria, type NomeIcone } from '../ui/Icone';

const BOTAO: Record<Acao, { nome: string; icone: NomeIcone; feito: string }> = {
  ASSUMIR: { nome: 'Assumir', icone: 'andamento', feito: 'O chamado é seu.' },
  CONCLUIR: { nome: 'Marcar como pronto', icone: 'pronto', feito: 'Pronto! Quem pediu vai confirmar.' },
  AGUARDAR: { nome: 'Deixar aguardando', icone: 'pausa', feito: 'Chamado em espera.' },
  RETOMAR: { nome: 'Retomar', icone: 'andamento', feito: 'De volta ao trabalho.' },
  CONFIRMAR: { nome: 'Sim, ficou bom', icone: 'pronto', feito: 'Chamado encerrado. Valeu por avisar!' },
  REABRIR: { nome: 'Ainda não', icone: 'reabrir', feito: 'Chamado reaberto.' },
  CANCELAR: { nome: 'Cancelar chamado', icone: 'x', feito: 'Chamado cancelado.' },
};
const PERGUNTA: Partial<Record<Acao, { titulo: string; dica: string; botao: string; precisa: boolean }>> = {
  CONCLUIR: { titulo: 'O que foi feito?', dica: 'Ex.: troquei a lâmpada e limpei o filtro.', botao: 'Marcar como pronto', precisa: false },
  AGUARDAR: { titulo: 'O que está faltando?', dica: 'Ex.: esperando chegar o cabo novo.', botao: 'Deixar aguardando', precisa: true },
  REABRIR: { titulo: 'O que ainda está errado?', dica: 'Conte o que continua acontecendo.', botao: 'Reabrir chamado', precisa: true },
};
const RAPIDAS = ['Estou indo aí.', 'Pode testar agora?', 'Preciso de uma peça, te aviso.'];

export function Detalhe({ id }: { id: number }) {
  const eu = useEu(); const ti = ehDaTI(eu);
  const { data: c, error } = useChamado(id);
  const [pergunta, setPergunta] = useState<Acao | null>(null);
  const caixa = useRef<HTMLTextAreaElement>(null);
  const agir = useMudar(({ acao, texto }: { acao: Acao; texto?: string }) => fonte.agir(id, acao, c!.versao, texto), (_r, { acao }) => {
    setPergunta(null); avisar(BOTAO[acao].feito); if (acao === 'CONCLUIR' || acao === 'CONFIRMAR') tocarCampainha();
  });
  const priorizar = useMudar((p: Prioridade) => fonte.priorizar(id, p, c!.versao), (_r, p) => avisar(`Prioridade ${NOME_PRIORIDADE[p].toLowerCase()}.`));
  const acoes = c ? acoesPossiveis(c, eu) : [];
  const fazer = (acao: Acao) => { if (!acoes.includes(acao) || agir.isPending) return; if (PERGUNTA[acao]) setPergunta(acao); else agir.mutate({ acao }); };
  const copiar = () => navigator.clipboard.writeText(enderecoDe('fila', id)).then(() => avisar('Link copiado.'), () => avisar('O navegador não deixou copiar.', 'ruim'));
  useAtalhos({ a: () => fazer('ASSUMIR'), p: () => fazer('CONCLUIR'), e: () => fazer('AGUARDAR'), r: () => caixa.current?.focus(), escape: () => ir('fila') });

  if (error) return <section className="painel detalhe"><Vazio icone="alerta" titulo={error.message} /></section>;
  if (!c) return <section className="painel detalhe carregando" aria-busy="true" />;

  const tom = c.status === 'PRONTO' ? 'pronto' : c.status === 'ENCERRADO' || c.status === 'CANCELADO' ? 'fim' : c.prioridade === 'URGENTE' ? 'urgente' : 'normal';
  const principal = (['ASSUMIR', 'CONCLUIR'] as const).find((a) => acoes.includes(a));
  const conversaAberta = c.status !== 'ENCERRADO' && c.status !== 'CANCELADO';

  return (
    <section className="painel detalhe" aria-label={`Chamado ${id}`}>
      <div className="detalhe-rolagem">
        <header className={`capa capa-${tom}`}>
          <div className="capa-linha">
            <BotaoIcone icone="voltar" nome="Voltar" className="voltar" onClick={() => ir('fila')} />
            <span className="capa-numero">Chamado {c.id}</span><span className="folga" />
            {ti && conversaAberta && c.status !== 'PRONTO' && <MenuPrioridade atual={c.prioridade} aoMudar={(p) => priorizar.mutate(p)} />}
            <BotaoIcone icone="link" nome="Copiar link" onClick={copiar} />
            {acoes.includes('CANCELAR') && <BotaoIcone icone="x" nome="Cancelar chamado" onClick={() => fazer('CANCELAR')} />}
          </div>
          <div className="capa-corpo">
            <span className={`peca peca-${tom} peca-grande`}><Icone nome={iconeDaCategoria(c.categoria.nome)} t={32} peso="duo" /></span>
            <div className="capa-titulo"><h1>{c.sala.nome}</h1><p>{c.categoria.nome}{c.sala.local && `, ${c.sala.local}`}</p></div>
            {ti && principal && (
              <div className="capa-acoes">
                {acoes.includes('AGUARDAR') && <BotaoIcone icone="pausa" nome="Deixar aguardando" tecla="E" onClick={() => fazer('AGUARDAR')} />}
                {acoes.includes('RETOMAR') && <BotaoIcone icone="andamento" nome="Retomar" onClick={() => fazer('RETOMAR')} />}
                <Dica texto={BOTAO[principal].nome} tecla={principal === 'ASSUMIR' ? 'A' : 'P'}><Botao icone={BOTAO[principal].icone} tipo={principal === 'CONCLUIR' ? 'pronto' : 'cheio'} disabled={agir.isPending} onClick={() => fazer(principal)}>{BOTAO[principal].nome}</Botao></Dica>
              </div>
            )}
          </div>
          <Caminho status={c.status} />
        </header>

        {acoes.includes('CONFIRMAR') && (
          <div className="confirmar">
            <Icone nome="pronto" t={30} /><div><strong>{c.solicitante.id === eu.id ? 'Ficou resolvido?' : `${primeiroNome(c.solicitante.nome)} ainda não confirmou`}</strong><p>Sem resposta em 5 dias úteis, o chamado fecha sozinho.</p></div>
            <Botao tipo="suave" onClick={() => fazer('REABRIR')}>{c.solicitante.id === eu.id ? 'Ainda não' : 'Reabrir'}</Botao>
            <Botao icone="check" tipo="pronto" onClick={() => fazer('CONFIRMAR')} disabled={agir.isPending}>{c.solicitante.id === eu.id ? 'Sim, ficou bom' : 'Encerrar'}</Botao>
          </div>
        )}

        <div className="relato">
          <p>{c.descricao}</p>
          {c.fotos.length > 0 && <div className="fotos">{c.fotos.map((f, i) => <a key={i} href={f} target="_blank" rel="noreferrer"><img src={f} alt={`Foto ${i + 1} do chamado`} /></a>)}</div>}
          <div className="fatos">
            <span><Avatar pessoa={c.solicitante} t={26} dica={false} />{c.solicitante.nome}</span>
            <span><Icone nome="relogio" t={17} />{dataHora(c.abertoEm)}</span>
            <span className={c.salaUtilizavel ? '' : 'fato-ruim'}><Icone nome="porta" t={17} />{c.salaUtilizavel ? 'Dá' : 'Não dá'} para {c.sala.tipo === 'SALA' ? 'usar a sala' : 'trabalhar'}</span>
            {c.tecnico && <span><Avatar pessoa={c.tecnico} t={26} dica={false} />{c.tecnico.id === eu.id ? 'Com você' : `Com ${primeiroNome(c.tecnico.nome)}`}</span>}
          </div>
        </div>

        {ti && <LinhaDaSala c={c} />}
        <Conversa c={c} euId={eu.id} />
      </div>
      {conversaAberta && <Escrever id={id} ti={ti} caixa={caixa} />}
      {pergunta && <Perguntar key={pergunta} acao={pergunta} ocupado={agir.isPending} aoFechar={() => setPergunta(null)} aoEnviar={(texto) => agir.mutate({ acao: pergunta, texto })} />}
    </section>
  );
}

function MenuPrioridade({ atual, aoMudar }: { atual: Prioridade; aoMudar: (p: Prioridade) => void }) {
  return (
    <Menu.Root>
      <Dica texto="Mudar prioridade"><Menu.Trigger className="escolher" aria-label={`Mudar prioridade, agora ${NOME_PRIORIDADE[atual].toLowerCase()}`}><Icone nome="bandeira" t={16} peso="cheio" className={`cor-${atual}`} />{NOME_PRIORIDADE[atual]}<Icone nome="baixo" t={13} /></Menu.Trigger></Dica>
      <Menu.Portal><Menu.Positioner sideOffset={8} align="end" className="menu-lugar"><Menu.Popup className="menu">
        <Menu.RadioGroup value={atual} onValueChange={(v) => aoMudar(v as Prioridade)}>
          {(['URGENTE', 'NORMAL', 'BAIXA'] as const).map((p) => (
            <Menu.RadioItem key={p} value={p} closeOnClick className="menu-item"><Icone nome="bandeira" t={18} peso="cheio" className={`cor-${p}`} />{NOME_PRIORIDADE[p]}<Menu.RadioItemIndicator className="menu-check"><Icone nome="check" t={17} /></Menu.RadioItemIndicator></Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Popup></Menu.Positioner></Menu.Portal>
    </Menu.Root>
  );
}

const ETAPAS: { chave: string; nome: string; status: Status[] }[] = [
  { chave: 'aberto', nome: 'Aberto', status: ['ABERTO', 'CANCELADO'] }, { chave: 'fazendo', nome: 'Em andamento', status: ['EM_ANDAMENTO', 'AGUARDANDO'] },
  { chave: 'pronto', nome: 'Pronto', status: ['PRONTO'] }, { chave: 'fim', nome: 'Encerrado', status: ['ENCERRADO'] },
];
function Caminho({ status }: { status: Status }) {
  const agora = ETAPAS.findIndex((e) => e.status.includes(status));
  return (
    <ol className="caminho" aria-label="Caminho do chamado">
      {ETAPAS.map((e, i) => (
        <li key={e.chave} className={i < agora ? 'passou' : i === agora ? `agora sit-${status}` : ''} aria-current={i === agora ? 'step' : undefined}>
          {i === agora ? <Icone nome={ICONE_STATUS[status]} t={16} /> : i < agora && <Icone nome="check" t={14} />}{i === agora ? NOME_STATUS[status] : e.nome}
        </li>
      ))}
    </ol>
  );
}

/** Os últimos 90 dias da sala em uma linha: mostra de relance se o defeito é o mesmo de sempre. */
function LinhaDaSala({ c }: { c: Chamado }) {
  const dias = (iso: string) => (Date.now() - Date.parse(iso)) / 86_400_000;
  const n = repeticoes(c);
  const pontos = [...c.historicoSala.map((v) => ({ ...v, este: false })), { id: c.id, categoria: c.categoria.nome, abertoEm: c.abertoEm, status: c.status, este: true }]
    .filter((v) => dias(v.abertoEm) <= 90).sort((a, b) => a.abertoEm.localeCompare(b.abertoEm));
  // Chamados do mesmo dia cairiam um em cima do outro: afasta para a esquerda o suficiente para ver todos.
  const lugar = pontos.map((v) => Math.max(0, 1 - dias(v.abertoEm) / 90) * 100);
  for (let i = lugar.length - 2; i >= 0; i -= 1) lugar[i] = Math.max(0, Math.min(lugar[i]!, lugar[i + 1]! - 5.5));
  return (
    <div className={`linha-sala${n >= LIMITE_REPETIDO ? ' repete' : ''}`}>
      <div className="linha-sala-topo">
        <h2>{c.sala.tipo === 'SALA' ? 'Esta sala' : 'Este setor'} em 90 dias</h2>
        {n >= LIMITE_REPETIDO ? <span className="repetido"><Icone nome="alerta" t={16} />{n}º chamado de {c.categoria.nome.toLowerCase()}</span>
          : <span>{pontos.length === 1 ? 'Primeiro chamado' : `${pontos.length} chamados`}</span>}
      </div>
      <div className="trilho">
        {pontos.map((v, i) => {
          const igual = v.categoria === c.categoria.nome;
          return (
            <Dica key={v.id} texto={`${v.categoria}, ${v.este ? 'este chamado' : `há ${haQuanto(v.abertoEm)}`}`} lado="top">
              <a href={`#fila-${v.id}`} className={`ponto${igual ? ' igual' : ''}${v.este ? ' este' : ''}`} style={{ left: `${lugar[i]}%` }} aria-label={`Chamado ${v.id}, ${v.categoria}`}><Icone nome={iconeDaCategoria(v.categoria)} t={16} /></a>
            </Dica>
          );
        })}
      </div>
      <div className="trilho-datas"><span>há 90 dias</span><span>hoje</span></div>
    </div>
  );
}

type Item = { em: string; ordem: number } & ({ tipo: 'fala'; fala: Comentario } | { tipo: 'evento'; evento: Evento });
function Conversa({ c, euId }: { c: Chamado; euId: number }) {
  const itens: Item[] = [
    ...c.eventos.map((evento, i) => ({ tipo: 'evento' as const, evento, em: evento.em, ordem: i })),
    ...c.comentarios.map((fala, i) => ({ tipo: 'fala' as const, fala, em: fala.em, ordem: 1000 + i })),
  ].sort((a, b) => a.em.localeCompare(b.em) || a.ordem - b.ordem);
  return (
    <ol className="conversa" aria-label="Conversa e histórico">
      {itens.map((it) => (it.tipo === 'evento' ? (
        <li key={`e${it.evento.id}`} className="evento"><i data-para={it.evento.campo === 'status' ? it.evento.para : undefined} /><span>{frase(it.evento)}</span><time dateTime={it.em}>{dataHora(it.em)}</time></li>
      ) : (
        <li key={`c${it.fala.id}`} className={`fala${it.fala.autor.id === euId ? ' minha' : ''}${it.fala.interno ? ' interna' : ''}`}>
          <Avatar pessoa={it.fala.autor} t={32} />
          <div><p>{it.fala.texto}</p><small>{it.fala.interno && <><Icone nome="cadeado" t={13} />Só a TI vê, </>}{primeiroNome(it.fala.autor.nome)}, {dataHora(it.fala.em)}</small></div>
        </li>
      )))}
    </ol>
  );
}
function frase(e: Evento): string {
  const quem = e.autor ? primeiroNome(e.autor.nome) : 'O sistema';
  if (e.campo === 'prioridade') return `${quem} mudou a prioridade para ${e.para?.toLowerCase()}`;
  const frases: Record<string, string> = {
    Aberto: `${quem} abriu o chamado`, 'Em andamento': e.de === 'Pronto' ? `${quem} reabriu o chamado` : e.de === 'Aguardando' ? `${quem} retomou o chamado` : `${quem} assumiu o chamado`,
    Aguardando: `${quem} deixou aguardando`, Pronto: `${quem} marcou como pronto`, Encerrado: `${quem} encerrou o chamado`, Cancelado: `${quem} cancelou o chamado`,
  };
  return frases[e.para ?? ''] ?? `${quem} atualizou o chamado`;
}

function Escrever({ id, ti, caixa }: { id: number; ti: boolean; caixa: React.RefObject<HTMLTextAreaElement | null> }) {
  const [texto, setTexto] = useState(''); const [quem, setQuem] = useState<'todos' | 'ti'>('todos');
  const enviar = useMudar((t: string) => fonte.comentar(id, t, quem === 'ti'), () => setTexto(''));
  const mandar = (e?: FormEvent) => { e?.preventDefault(); if (texto.trim() && !enviar.isPending) enviar.mutate(texto); };
  const teclar = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); mandar(); } if (e.key === 'Escape') caixa.current?.blur(); };
  return (
    <form className={`escrever${quem === 'ti' ? ' escrever-interno' : ''}`} onSubmit={mandar}>
      {ti && !texto && quem === 'todos' && <div className="rapidas">{RAPIDAS.map((r) => <button key={r} type="button" onClick={() => { setTexto(r); caixa.current?.focus(); }}>{r}</button>)}</div>}
      <div className="escrever-caixa">
        <textarea ref={caixa} rows={1} value={texto} maxLength={2000} onChange={(e) => setTexto(e.target.value)} onKeyDown={teclar} aria-label="Escrever mensagem" placeholder={quem === 'ti' ? 'Anotação que só a TI vê' : 'Mensagem'} />
        {ti && <Capsulas nome="Quem vai ver" valor={quem} aoMudar={setQuem} opcoes={[{ valor: 'todos', rotulo: 'Todos', icone: 'pessoas' }, { valor: 'ti', rotulo: 'Só TI', icone: 'cadeado' }]} className="mini" />}
        <Dica texto="Enviar" tecla="Enter" lado="top"><button type="submit" className="enviar" aria-label="Enviar" disabled={!texto.trim()}><Icone nome="enviar" /></button></Dica>
      </div>
    </form>
  );
}

function Perguntar({ acao, ocupado, aoFechar, aoEnviar }: { acao: Acao; ocupado: boolean; aoFechar: () => void; aoEnviar: (t: string) => void }) {
  const p = PERGUNTA[acao]!; const [texto, setTexto] = useState('');
  return (
    <Janela aberta titulo={p.titulo} aoFechar={aoFechar}>
      <form className="janela-corpo" onSubmit={(e) => { e.preventDefault(); aoEnviar(texto); }}>
        <textarea className="texto-livre" rows={4} autoFocus value={texto} maxLength={2000} onChange={(e) => setTexto(e.target.value)} placeholder={p.dica} aria-label={p.titulo} />
        <div className="janela-pe"><Botao tipo="suave" onClick={aoFechar}>Voltar</Botao><Botao type="submit" icone={BOTAO[acao].icone} disabled={ocupado || (p.precisa && !texto.trim())}>{p.botao}</Botao></div>
      </form>
    </Janela>
  );
}
