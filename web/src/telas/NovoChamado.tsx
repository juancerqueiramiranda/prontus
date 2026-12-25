import { Fragment, useRef, useState } from 'react';
import { useCategorias, useChamados, useMudar, useSalas } from '../consultas';
import { fonte } from '../dados';
import { estaNaFila, haQuanto, semAcento, type TipoDeLugar } from '../dominio';
import { SEM_BLOCO, porLugar } from '../lugares';
import { ir } from '../rota';
import { tocarCampainha } from '../som';
import { Botao, BotaoIcone, Janela, avisar } from '../ui/basicos';
import { Icone, iconeDaCategoria } from '../ui/Icone';
import { FiltroDeBloco, FiltroDeTipo, noBloco } from '../ui/Filtros';
import { CHEGADA, Sinal } from '../ui/Sinal';

const MAX_FOTOS = 3;
/** Reduz a foto antes de guardar: a do celular costuma ter vários megas. */
async function encolher(arquivo: File): Promise<string> {
  const img = await createImageBitmap(arquivo); const escala = Math.min(1, 1280 / Math.max(img.width, img.height));
  const tela = document.createElement('canvas'); tela.width = Math.round(img.width * escala); tela.height = Math.round(img.height * escala);
  tela.getContext('2d')!.drawImage(img, 0, 0, tela.width, tela.height); img.close();
  // O servidor aceita até 600 mil bytes, e o texto da foto ocupa um terço a mais. Foto muito cheia de detalhe perde um pouco de qualidade.
  for (const qualidade of [0.8, 0.6, 0.4]) { const foto = tela.toDataURL('image/jpeg', qualidade); if (foto.length < 780_000) return foto; }
  return tela.toDataURL('image/jpeg', 0.2);
}

export function NovoChamado({ salaInicial, aoFechar }: { salaInicial: number | null; aoFechar: () => void }) {
  const { data: salas = [] } = useSalas(); const { data: categorias = [] } = useCategorias(); const { data: chamados = [] } = useChamados();
  const [salaId, setSala] = useState<number | null>(salaInicial); const [categoriaId, setCategoria] = useState<number | null>(null);
  const [usa, setUsa] = useState<boolean | null>(null); const [descricao, setDescricao] = useState(''); const [fotos, setFotos] = useState<string[]>([]);
  const [busca, setBusca] = useState(''); const [bloco, setBloco] = useState<string | null>(null); const [tipoEscolhido, setTipo] = useState<TipoDeLugar | null>(null); const [criado, setCriado] = useState<number | null>(null); const arquivo = useRef<HTMLInputElement>(null);
  const abrir = useMudar(fonte.abrir, (c) => { setCriado(c.id); tocarCampainha(CHEGADA); });

  const ativas = salas.filter((s) => s.ativa); const sala = ativas.find((s) => s.id === salaId); const categoria = categorias.find((k) => k.id === categoriaId);
  const tipo = tipoEscolhido ?? sala?.tipo ?? (ativas.some((s) => s.tipo === 'SALA') ? 'SALA' : 'SETOR'); const doTipo = ativas.filter((s) => s.tipo === tipo);
  // A busca procura em tudo, salas e setores.
  const visiveis = (busca.trim() ? ativas : doTipo).filter((s) => noBloco(s, bloco) && semAcento(`${s.nome} ${s.local ?? ''}`).includes(semAcento(busca.trim())));
  const muitas = ativas.length > 12;
  const grupos = porLugar(visiveis); const semLugar = grupos.every((b) => !b.bloco && b.andares.every((a) => !a.andar));
  const jaAbertos = chamados.filter((c) => c.sala.id === salaId && estaNaFila(c));
  const falta = !sala ? 'Escolha onde foi' : !categoria ? 'Diga o que deu problema' : usa === null ? sala.tipo === 'SALA' ? 'Diga se dá para usar a sala' : 'Diga se dá para trabalhar' : !descricao.trim() ? 'Conte o que aconteceu' : null;

  const escolherFotos = async (lista: FileList | null) => {
    try { const novas = await Promise.all([...(lista ?? [])].slice(0, MAX_FOTOS - fotos.length).map(encolher)); setFotos((f) => [...f, ...novas]); }
    catch { avisar('Não consegui abrir essa foto. Tente JPG ou PNG.', 'ruim'); }
    if (arquivo.current) arquivo.current.value = '';
  };
  const enviar = () => { if (!falta) abrir.mutate({ salaId: salaId!, categoriaId: categoriaId!, descricao, salaUtilizavel: usa!, fotos }); };

  if (criado) {
    return (
      <Janela aberta titulo="Chamado aberto" aoFechar={aoFechar} semTopo>
        <Aberto numero={criado} sala={sala?.nome ?? ''} problema={categoria?.nome ?? ''} parada={usa === false} aoAcompanhar={() => { aoFechar(); ir('fila', criado); }} aoFechar={aoFechar} />
      </Janela>
    );
  }
  return (
    <Janela aberta titulo="O que aconteceu?" larga aoFechar={aoFechar}>
      <div className="novo">
        <section>
          <h3>Onde?</h3>
          {muitas && <div className="busca-curta"><Icone nome="buscar" t={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar sala ou setor" aria-label="Procurar sala ou setor" /></div>}
          {!busca.trim() && <FiltroDeTipo salas={ativas} valor={tipo} aoMudar={(t) => { setTipo(t); setBloco(null); }} />}
          <FiltroDeBloco salas={doTipo} valor={bloco} aoMudar={setBloco} />
          <div className="escolhas-sala" role="radiogroup" aria-label="Onde">
            {grupos.flatMap((b) => b.andares.map((a) => (
              <Fragment key={`${b.bloco}, ${a.andar}`}>
                {muitas && !semLugar && <h4>{[b.bloco ?? SEM_BLOCO, a.andar].filter(Boolean).join(', ')}</h4>}
                {a.salas.map((s) => <button key={s.id} type="button" role="radio" aria-checked={s.id === salaId} aria-label={s.local ? `${s.nome}, ${s.local}` : s.nome} onClick={() => setSala(s.id)}><strong>{s.nome}</strong>{!muitas && <span>{s.local}</span>}</button>)}
              </Fragment>
            )))}
          </div>
          {jaAbertos.length > 0 && <p className="ja-aberto"><Icone nome="alerta" t={17} />Já tem chamado {sala?.tipo === 'SETOR' ? 'nesse setor' : 'nessa sala'}: {jaAbertos.map((c) => `${c.categoria.nome.toLowerCase()} (há ${haQuanto(c.abertoEm)})`).join(', ')}.</p>}
          <h3>O que deu problema?</h3>
          <div className="escolhas-peca" role="radiogroup" aria-label="O que deu problema">
            {categorias.map((k) => <button key={k.id} type="button" role="radio" aria-checked={k.id === categoriaId} onClick={() => setCategoria(k.id)}><Icone nome={iconeDaCategoria(k.nome)} t={26} peso="duo" /><span>{k.nome}</span></button>)}
          </div>
        </section>
        <section>
          <h3>{sala?.tipo === 'SETOR' ? 'Dá para trabalhar assim?' : sala ? 'Dá para usar a sala assim?' : 'Dá para usar assim?'}</h3>
          <div className="escolhas-uso" role="radiogroup" aria-label="Dá para usar assim">
            <button type="button" role="radio" aria-checked={usa === true} onClick={() => setUsa(true)}><Icone nome="pronto" t={22} /><strong>Dá</strong><span>Incomoda, mas funciona</span></button>
            <button type="button" role="radio" aria-checked={usa === false} className="uso-nao" onClick={() => setUsa(false)}><Icone nome="alerta" t={22} /><strong>Não dá</strong><span>Vai para o topo da fila</span></button>
          </div>
          <h3>Conte rapidinho</h3>
          <textarea className="texto-livre" rows={5} maxLength={2000} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: não liga desde cedo, a luz pisca três vezes e apaga." aria-label="O que aconteceu" />
          <div className="novo-fotos">
            {fotos.map((f, i) => <span key={i}><img src={f} alt={`Foto ${i + 1}`} /><BotaoIcone icone="x" nome="Tirar foto" onClick={() => setFotos(fotos.filter((_, j) => j !== i))} /></span>)}
            {fotos.length < MAX_FOTOS && <Botao tipo="suave" icone="foto" onClick={() => arquivo.current?.click()}>{fotos.length ? 'Mais uma foto' : 'Juntar foto'}</Botao>}
            <input ref={arquivo} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => void escolherFotos(e.target.files)} />
          </div>
        </section>
      </div>
      <footer className="novo-pe"><span aria-live="polite">{falta ?? `${sala!.nome}, ${categoria!.nome.toLowerCase()}${usa ? '' : ', urgente'}`}</span><Botao grande icone="campainha" className={abrir.isPending ? 'chamando' : ''} disabled={!!falta || abrir.isPending} onClick={enviar}>{abrir.isPending ? 'Chamando a TI...' : 'Abrir chamado'}</Botao></footer>
    </Janela>
  );
}

function Aberto({ numero, sala, problema, parada, aoAcompanhar, aoFechar }: { numero: number; sala: string; problema: string; parada: boolean; aoAcompanhar: () => void; aoFechar: () => void }) {
  const [toque, setToque] = useState(0);
  return (
    <div className="aberto">
      <button type="button" className="aberto-sinal" aria-label="Tocar a campainha de novo" onClick={() => { tocarCampainha(CHEGADA); setToque((n) => n + 1); }}><Sinal key={toque} sala={sala} problema={problema} parada={parada} /></button>
      <h2>A TI recebeu seu chamado</h2>
      <p>Chamado {numero}, {problema.toLowerCase()}</p>
      {parada && <p className="aberto-parada">Vai para o topo da fila</p>}
      <div className="aberto-pe"><Botao tipo="suave" grande onClick={aoFechar}>Fechar</Botao><Botao grande autoFocus onClick={aoAcompanhar}>Acompanhar</Botao></div>
    </div>
  );
}
