import { useMemo, useState, type KeyboardEvent } from 'react';
import { useChamados, useEu, useSalas } from '../consultas';
import { NOME_STATUS, ehDaTI, semAcento } from '../dominio';
import { ir } from '../rota';
import { Janela } from '../ui/basicos';
import { Icone, iconeDaCategoria, type NomeIcone } from '../ui/Icone';

interface Achado { chave: string; icone: NomeIcone; texto: string; lado?: string; fazer: () => void }
/** Busca de tudo em um lugar só (Ctrl K): chamados, salas e ações. */
export function Comando({ aoFechar, aoAbrir, acoes }: { aoFechar: () => void; aoAbrir: (salaId?: number) => void; acoes: Achado[] }) {
  const eu = useEu(); const { data: chamados = [] } = useChamados(); const { data: salas = [] } = useSalas();
  const [q, setQ] = useState(''); const [i, setI] = useState(0);
  const achados = useMemo<Achado[]>(() => {
    const t = semAcento(q.trim()); const tem = (s: string) => t.split(/\s+/).every((p) => semAcento(s).includes(p));
    const cs = chamados.filter((c) => t && tem(`${c.id} ${c.sala.nome} ${c.categoria.nome} ${c.descricao} ${c.solicitante.nome}`)).slice(0, 7)
      .map((c) => ({ chave: `c${c.id}`, icone: iconeDaCategoria(c.categoria.nome), texto: `${c.sala.nome}, ${c.categoria.nome.toLowerCase()}`, lado: `${c.id}, ${NOME_STATUS[c.status].toLowerCase()}`, fazer: () => ir('fila', c.id) }));
    const ss = salas.filter((s) => t && s.ativa && tem(`${s.nome} ${s.local ?? ''}`)).slice(0, 4)
      .map((s) => ({ chave: `s${s.id}`, icone: 'campainha' as const, texto: `Abrir chamado em ${s.nome}`, ...(s.local ? { lado: s.local } : {}), fazer: () => aoAbrir(s.id) }));
    return [...cs, ...ss, ...acoes.filter((a) => !t || tem(a.texto))];
  }, [q, chamados, salas, acoes, aoAbrir]);
  const escolher = (a: Achado | undefined) => { if (a) { aoFechar(); a.fazer(); } };
  const teclar = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(achados.length - 1, x + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)); }
    if (e.key === 'Enter') { e.preventDefault(); escolher(achados[i]); }
  };
  return (
    <Janela aberta titulo="Buscar" semTopo aoFechar={aoFechar}>
      <div className="comando">
        <div className="comando-busca"><Icone nome="buscar" t={21} /><input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} onKeyDown={teclar} placeholder={ehDaTI(eu) ? 'Sala, setor, problema, pessoa ou número' : 'Sala, setor ou problema'} aria-label="Buscar" role="combobox" aria-expanded aria-controls="achados" aria-activedescendant={achados[i] ? `ach-${achados[i].chave}` : undefined} /></div>
        <ul id="achados" role="listbox">{achados.map((a, n) => (
          <li key={a.chave} id={`ach-${a.chave}`} role="option" aria-selected={n === i} onMouseMove={() => setI(n)} onClick={() => escolher(a)}><Icone nome={a.icone} t={20} /><span>{a.texto}</span>{a.lado && <small>{a.lado}</small>}</li>
        ))}</ul>
        {!achados.length && <p>Nada com "{q}".</p>}
      </div>
    </Janela>
  );
}
