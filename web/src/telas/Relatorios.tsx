import { useMemo } from 'react';
import { useChamados } from '../consultas';
import type { ChamadoResumo } from '../dominio';
import { Dica } from '../ui/basicos';
import { Icone, iconeDaCategoria, type NomeIcone } from '../ui/Icone';

const DIA = 86_400_000; const SEMANAS = 12;
const contar = (lista: string[]) => [...lista.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
const duracao = (ms: number) => { const h = ms / 3_600_000; return h < 1 ? `${Math.round(h * 60)} min` : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} dias`; };

export function Relatorios() {
  const { data = [] } = useChamados();
  const r = useMemo(() => {
    const agora = Date.now(); const t = (iso: string) => Date.parse(iso);
    const validos = data.filter((c) => c.status !== 'CANCELADO'); const noPeriodo = validos.filter((c) => agora - t(c.abertoEm) < SEMANAS * 7 * DIA);
    const mes = validos.filter((c) => agora - t(c.abertoEm) < 30 * DIA); const feitos = noPeriodo.filter((c) => c.prontoEm);
    const tempos = feitos.map((c) => t(c.prontoEm!) - t(c.abertoEm)).sort((a, b) => a - b);
    const semanas = Array.from({ length: SEMANAS }, (_, i) => {
      const fim = agora - (SEMANAS - 1 - i) * 7 * DIA; const n = noPeriodo.filter((c) => t(c.abertoEm) <= fim && t(c.abertoEm) > fim - 7 * DIA).length;
      return { n, rotulo: new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'numeric' }).format(fim - 6 * DIA) };
    });
    return { mes: mes.length, parou: mes.filter((c) => !c.salaUtilizavel).length, meio: tempos.length ? tempos[Math.floor(tempos.length / 2)]! : null, semanas, salas: contar(noPeriodo.map((c: ChamadoResumo) => (c.sala.local ? `${c.sala.nome}, ${c.sala.local}` : c.sala.nome))), tipos: contar(noPeriodo.map((c) => c.categoria.nome)) };
  }, [data]);
  const topo = Math.max(1, ...r.semanas.map((s) => s.n));
  return (
    <section className="painel pagina">
      <header className="pagina-topo"><div><h1>Relatórios</h1><p>Últimas {SEMANAS} semanas.</p></div></header>
      <div className="numeros">
        <div className="numero"><b>{r.mes}</b><span>chamados em 30 dias</span></div>
        <div className="numero"><b>{r.meio === null ? 'Sem dados' : duracao(r.meio)}</b><span>é o tempo em que metade fica pronta</span></div>
        <div className="numero"><b>{r.parou}{r.parou > 0 && <Icone nome="alerta" t={22} />}</b><span>pararam uma sala ou um setor em 30 dias</span></div>
      </div>
      <figure className="quadro">
        <figcaption>Chamados por semana<span>A última barra é a semana atual.</span></figcaption>
        <div className="colunas">
          {r.semanas.map((s, i) => (
            <Dica key={i} lado="top" texto={`Semana de ${s.rotulo}: ${s.n} ${s.n === 1 ? 'chamado' : 'chamados'}`}>
              <div className="coluna" tabIndex={0} role="img" aria-label={`Semana de ${s.rotulo}: ${s.n}`}><span><i style={{ height: `${(s.n / topo) * 100}%` }}>{s.n > 0 && s.n === topo && <b>{s.n}</b>}</i></span><small>{i % 2 === 1 ? s.rotulo : ''}</small></div>
            </Dica>
          ))}
        </div>
      </figure>
      <div className="quadros"><Placar titulo="Onde mais tem chamado" itens={r.salas} icone={() => 'porta'} /><Placar titulo="O que mais dá problema" itens={r.tipos} icone={iconeDaCategoria} /></div>
    </section>
  );
}
function Placar({ titulo, itens, icone }: { titulo: string; itens: [string, number][]; icone: (n: string) => NomeIcone }) {
  const topo = itens[0]?.[1] ?? 1;
  return <figure className="quadro"><figcaption>{titulo}</figcaption><ol className="placar">{itens.map(([nome, n]) => <li key={nome}><Icone nome={icone(nome)} t={20} peso="duo" /><span>{nome}</span><b>{n}</b><i style={{ width: `${(n / topo) * 100}%` }} /></li>)}</ol></figure>;
}
