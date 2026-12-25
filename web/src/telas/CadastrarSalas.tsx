import { useDeferredValue, useMemo, useState } from 'react';
import { useMudar, useSalas } from '../consultas';
import { fonte } from '../dados';
import type { TipoDeLugar } from '../dominio';
import { MAX_SALAS, SEM_BLOCO, conferir, contar, palavras, nomeDoAndar, porLugar, salasDaFaixa, salasDaLista, type SalaNova } from '../lugares';
import { Botao, Campo, Janela, avisar } from '../ui/basicos';
import { Capsulas } from '../ui/Gota';
import { Icone } from '../ui/Icone';

type Modo = 'faixa' | 'lista' | 'uma';
const AJUDA: Record<Modo, string> = {
  faixa: 'Para salas numeradas. Se os andares são parecidos, preencha o último andar e crie o bloco inteiro.',
  lista: 'Copie as colunas de uma planilha: nome, bloco e andar. Só o nome é obrigatório.',
  uma: 'Para um lugar com nome próprio, como auditório ou recepção.',
};
const cabe = (s: SalaNova) => s.nome.length <= 80 && s.bloco.length <= 80 && s.andar.length <= 40;

/** Salas entram em sequência, por lista ou uma a uma. Setores têm nome próprio, então é sempre uma lista. */
export function CadastrarSalas({ tipoInicial, aoFechar, aoCriar }: { tipoInicial: TipoDeLugar; aoFechar: () => void; aoCriar: (tipo: TipoDeLugar) => void }) {
  const [tipo, setTipo] = useState(tipoInicial); const setor = tipo === 'SETOR'; const p = palavras(tipo);
  const { data: salas = [], isPending } = useSalas(); const [modoDaSala, setModo] = useState<Modo>('faixa'); const modo = setor ? 'lista' : modoDaSala;
  const [bloco, setBloco] = useState(''); const [andar, setAndar] = useState(''); const [ateAndar, setAteAndar] = useState('');
  const [nome, setNome] = useState('Sala'); const [de, setDe] = useState(''); const [ate, setAte] = useState('');
  const [propria, setPropria] = useState(''); const [texto, setTexto] = useState(''); const lista = useDeferredValue(texto);
  const pedidas = useMemo(() => (modo === 'faixa' ? salasDaFaixa({ nome, bloco, andar, ateAndar, de, ate })
    : modo === 'lista' ? salasDaLista(lista, { bloco, andar }, tipo)
      : propria.trim() ? [{ tipo, nome: propria.trim(), bloco: bloco.trim(), andar: nomeDoAndar(andar) }] : []), [modo, nome, bloco, andar, ateAndar, de, ate, lista, propria, tipo]);
  const { criar, repetidas } = useMemo(() => conferir(pedidas, salas), [pedidas, salas]);
  const grupos = useMemo(() => porLugar(criar), [criar]);
  const mandar = useMudar(() => fonte.criarSalas(criar), (r) => {
    avisar(`${contar(r.criadas, tipo)} criad${p.o}${r.criadas === 1 ? '' : 's'}.`); aoCriar(tipo);
  });
  const longa = criar.find((s) => !cabe(s));
  const erro = longa ? `Este nome é longo demais: ${longa.nome.slice(0, 40)}...` : criar.length > MAX_SALAS ? `Crie até ${MAX_SALAS} ${p.varios} de cada vez.`
    : modo === 'faixa' && de && ate && !pedidas.length ? (Number(ate) < Number(de) ? 'O último número precisa ser maior que o primeiro.' : `Confira os números. Dá para criar até ${MAX_SALAS} salas de cada vez.`) : null;
  const pronto = criar.length > 0 && !erro && !isPending && !mandar.isPending && lista === texto;

  return (
    <Janela aberta titulo="Cadastrar" larga aoFechar={aoFechar}>
      <form className="cadastrar" onSubmit={(e) => { e.preventDefault(); if (pronto) mandar.mutate(undefined); }}>
        <div className="cadastrar-corpo">
          <section className="cadastrar-campos">
            <Capsulas<TipoDeLugar> nome="O que cadastrar" valor={tipo} aoMudar={setTipo} opcoes={[{ valor: 'SALA', rotulo: 'Salas' }, { valor: 'SETOR', rotulo: 'Setores' }]} className="cheia" />
            {!setor && <Capsulas<Modo> nome="Como cadastrar" valor={modo} aoMudar={setModo} opcoes={[{ valor: 'faixa', rotulo: 'Em sequência' }, { valor: 'lista', rotulo: 'Colar lista' }, { valor: 'uma', rotulo: 'Uma sala' }]} className="cheia mini" />}
            <p>{setor ? 'Escreva um setor por linha ou cole as colunas de uma planilha: nome, bloco e andar.' : AJUDA[modo]}</p>
            {modo === 'lista' && <textarea className="texto-livre" rows={setor ? 8 : 6} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={setor ? 'Financeiro\nRecursos Humanos\nCompras\nAtendimento' : 'Sala 101\tBloco A\t1º andar\nSala 102\tBloco A\t1º andar\nAuditório\tBloco B\tTérreo'} aria-label={`Lista de ${p.varios}`} />}
            {modo === 'uma' && <Campo rotulo="Nome da sala" icone="porta" maxLength={80} value={propria} onChange={(e) => setPropria(e.target.value)} />}
            {modo === 'lista' && <h3>{setor ? 'Onde ficam (opcional)' : 'Para as linhas sem bloco ou andar'}</h3>}
            <div className="cadastrar-par">
              <CampoBloco valor={bloco} aoMudar={setBloco} />
              <Campo rotulo="Andar" maxLength={30} value={andar} onChange={(e) => setAndar(e.target.value)} />
              {modo === 'faixa' && <Campo rotulo="Até o andar" maxLength={30} value={ateAndar} onChange={(e) => setAteAndar(e.target.value)} />}
            </div>
            {modo === 'faixa' && <>
              <Campo rotulo="Nome antes do número" icone="porta" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} />
              <div className="cadastrar-par">
                <Campo rotulo="Do número" inputMode="numeric" maxLength={6} value={de} onChange={(e) => setDe(e.target.value)} />
                <Campo rotulo="Até o número" inputMode="numeric" maxLength={6} value={ate} onChange={(e) => setAte(e.target.value)} />
              </div>
            </>}
          </section>
          <section className="cadastrar-previa" aria-label="O que será criado">
            {erro ? <p className="cadastrar-erro"><Icone nome="alerta" t={17} />{erro}</p> : !criar.length ? <p className="cadastrar-nada">{repetidas ? `Tod${p.o}s ess${setor ? 'e' : 'a'}s ${p.varios} já existem.` : `${setor ? 'Os setores' : 'As salas'} aparecem aqui antes de você criar.`}</p> : grupos.map((b) => (
              <div key={b.bloco ?? ''}>
                <h3>{b.bloco ?? (grupos.length > 1 ? SEM_BLOCO : setor ? 'Setores' : 'Salas')}<span>{contar(b.total, tipo)}</span></h3>
                {b.andares.map((a) => <div key={a.andar ?? ''}>{a.andar && <h4>{a.andar}</h4>}<ul className="fichas">{a.salas.map((s, i) => <li key={i}>{s.nome}</li>)}</ul></div>)}
              </div>
            ))}
          </section>
        </div>
        <footer className="novo-pe"><span aria-live="polite">{repetidas > 0 && criar.length > 0 ? `${contar(repetidas, tipo)} já ${repetidas === 1 ? `existe e não será repetid${p.o}` : `existem e não serão repetid${p.o}s`}` : ''}</span><Botao type="submit" grande disabled={!pronto}>{mandar.isPending ? 'Criando...' : criar.length ? `Criar ${contar(criar.length, tipo)}` : `Criar ${p.varios}`}</Botao></footer>
      </form>
    </Janela>
  );
}

/** Sugere os blocos que já existem, para ninguém criar "Bloco A" e "bl. A". */
export function CampoBloco({ valor, aoMudar }: { valor: string; aoMudar: (v: string) => void }) {
  const { data: salas = [] } = useSalas(); const blocos = [...new Set(salas.flatMap((s) => (s.ativa && s.bloco ? [s.bloco] : [])))];
  return <><Campo rotulo="Bloco" list="blocos" autoComplete="off" maxLength={80} value={valor} onChange={(e) => aoMudar(e.target.value)} /><datalist id="blocos">{blocos.map((b) => <option key={b} value={b} />)}</datalist></>;
}
