import { useDeferredValue, useMemo, useState } from 'react';
import { useMudar, useSalas } from '../consultas';
import { fonte } from '../dados';
import { MAX_SALAS, SEM_BLOCO, conferir, contarSalas, nomeDoAndar, porLugar, salasDaFaixa, salasDaLista, type SalaNova } from '../lugares';
import { ir } from '../rota';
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

export function CadastrarSalas({ aoFechar }: { aoFechar: () => void }) {
  const { data: salas = [], isPending } = useSalas(); const [modo, setModo] = useState<Modo>('faixa');
  const [bloco, setBloco] = useState(''); const [andar, setAndar] = useState(''); const [ateAndar, setAteAndar] = useState('');
  const [nome, setNome] = useState('Sala'); const [de, setDe] = useState(''); const [ate, setAte] = useState('');
  const [propria, setPropria] = useState(''); const [texto, setTexto] = useState(''); const lista = useDeferredValue(texto);
  const pedidas = useMemo(() => (modo === 'faixa' ? salasDaFaixa({ nome, bloco, andar, ateAndar, de, ate })
    : modo === 'lista' ? salasDaLista(lista, { bloco, andar })
      : propria.trim() ? [{ nome: propria.trim(), bloco: bloco.trim(), andar: nomeDoAndar(andar) }] : []), [modo, nome, bloco, andar, ateAndar, de, ate, lista, propria]);
  const { criar, repetidas } = useMemo(() => conferir(pedidas, salas), [pedidas, salas]);
  const grupos = useMemo(() => porLugar(criar), [criar]);
  const mandar = useMudar(() => fonte.criarSalas(criar), (r) => {
    avisar(`${contarSalas(r.criadas)} ${r.criadas === 1 ? 'criada' : 'criadas'}.`); aoFechar(); ir('lugares');
  });
  const longa = criar.find((s) => !cabe(s));
  const erro = longa ? `Este nome é longo demais: ${longa.nome.slice(0, 40)}...` : criar.length > MAX_SALAS ? `Crie até ${MAX_SALAS} salas de cada vez.`
    : modo === 'faixa' && de && ate && !pedidas.length ? (Number(ate) < Number(de) ? 'O último número precisa ser maior que o primeiro.' : `Confira os números. Dá para criar até ${MAX_SALAS} salas de cada vez.`) : null;
  const pronto = criar.length > 0 && !erro && !isPending && !mandar.isPending && lista === texto;

  return (
    <Janela aberta titulo="Cadastrar salas" larga aoFechar={aoFechar}>
      <form className="cadastrar" onSubmit={(e) => { e.preventDefault(); if (pronto) mandar.mutate(undefined); }}>
        <div className="cadastrar-corpo">
          <section className="cadastrar-campos">
            <Capsulas<Modo> nome="Como cadastrar" valor={modo} aoMudar={setModo} opcoes={[{ valor: 'faixa', rotulo: 'Em sequência' }, { valor: 'lista', rotulo: 'Colar lista' }, { valor: 'uma', rotulo: 'Uma sala' }]} className="cheia" />
            <p>{AJUDA[modo]}</p>
            {modo === 'lista' && <textarea className="texto-livre" rows={7} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={'Sala 101\tBloco A\t1º andar\nSala 102\tBloco A\t1º andar\nAuditório\tBloco B\tTérreo'} aria-label="Lista de salas" />}
            {modo === 'uma' && <Campo rotulo="Nome da sala" icone="porta" maxLength={80} value={propria} onChange={(e) => setPropria(e.target.value)} />}
            {modo === 'lista' && <h3>Para as linhas sem bloco ou andar</h3>}
            <CampoBloco valor={bloco} aoMudar={setBloco} />
            <div className="cadastrar-par">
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
          <section className="cadastrar-previa" aria-label="Salas que serão criadas">
            {erro ? <p className="cadastrar-erro"><Icone nome="alerta" t={17} />{erro}</p> : !criar.length ? <p className="cadastrar-nada">{repetidas ? 'Todas essas salas já existem.' : 'As salas aparecem aqui antes de você criar.'}</p> : grupos.map((b) => (
              <div key={b.bloco ?? ''}>
                <h3>{b.bloco ?? SEM_BLOCO}<span>{contarSalas(b.total)}</span></h3>
                {b.andares.map((a) => <div key={a.andar ?? ''}>{a.andar && <h4>{a.andar}</h4>}<ul className="fichas">{a.salas.map((s, i) => <li key={i}>{s.nome}</li>)}</ul></div>)}
              </div>
            ))}
          </section>
        </div>
        <footer className="novo-pe"><span aria-live="polite">{repetidas > 0 && criar.length > 0 ? `${contarSalas(repetidas)} já ${repetidas === 1 ? 'existe e não será repetida' : 'existem e não serão repetidas'}` : ''}</span><Botao type="submit" grande disabled={!pronto}>{mandar.isPending ? 'Criando...' : criar.length ? `Criar ${contarSalas(criar.length)}` : 'Criar salas'}</Botao></footer>
      </form>
    </Janela>
  );
}

/** Sugere os blocos que já existem, para ninguém criar "Bloco A" e "bl. A". */
export function CampoBloco({ valor, aoMudar }: { valor: string; aoMudar: (v: string) => void }) {
  const { data: salas = [] } = useSalas(); const blocos = [...new Set(salas.flatMap((s) => (s.ativa && s.bloco ? [s.bloco] : [])))];
  return <><Campo rotulo="Bloco" list="blocos" autoComplete="off" maxLength={80} value={valor} onChange={(e) => aoMudar(e.target.value)} /><datalist id="blocos">{blocos.map((b) => <option key={b} value={b} />)}</datalist></>;
}
