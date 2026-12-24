import { Dialog } from '@base-ui/react/dialog';
import { Tooltip } from '@base-ui/react/tooltip';
import { useEffect, useId, useState, useSyncExternalStore, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactElement, type ReactNode } from 'react';
import { NOME_STATUS, iniciais, type Pessoa, type Status } from '../dominio';
import { Icone, type NomeIcone } from './Icone';

/** Texto que aparece ao passar o mouse ou focar pelo teclado. */
export function Dica({ texto, tecla, lado = 'bottom', children }: { texto: string; tecla?: string; lado?: 'top' | 'right' | 'bottom' | 'left'; children: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner side={lado} sideOffset={8} className="dica-lugar">
          <Tooltip.Popup className="dica">{texto}{tecla && <kbd>{tecla}</kbd>}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

type BotaoProps = ButtonHTMLAttributes<HTMLButtonElement> & { icone?: NomeIcone; tipo?: 'cheio' | 'suave' | 'leve' | 'perigo'; grande?: boolean };
export function Botao({ icone, tipo = 'cheio', grande, className = '', children, ...resto }: BotaoProps) {
  return (
    <button type="button" className={`botao botao-${tipo}${grande ? ' botao-grande' : ''} ${className}`} {...resto}>
      {icone && <Icone nome={icone} t={grande ? 21 : 18} />}<span>{children}</span>
    </button>
  );
}

export function BotaoIcone({ icone, nome, tecla, lado, ativo, className = '', ...resto }: ButtonHTMLAttributes<HTMLButtonElement> & {
  icone: NomeIcone; nome: string; tecla?: string; lado?: 'top' | 'right' | 'bottom' | 'left'; ativo?: boolean;
}) {
  return (
    <Dica texto={nome} {...(tecla ? { tecla } : {})} {...(lado ? { lado } : {})}>
      <button type="button" className={`so-icone${ativo ? ' ligado' : ''} ${className}`} aria-label={nome} aria-pressed={ativo} {...resto}><Icone nome={icone} /></button>
    </Dica>
  );
}

export function Avatar({ pessoa, t = 28, dica = true }: { pessoa: Pessoa; t?: number; dica?: boolean }) {
  const el = <span className={`avatar avatar-${pessoa.id % 5}`} style={{ width: t, height: t, fontSize: t * 0.38 }} role="img" aria-label={pessoa.nome}>{iniciais(pessoa.nome)}</span>;
  return dica ? <Dica texto={pessoa.nome}>{el}</Dica> : el;
}

const ICONE_STATUS: Record<Status, NomeIcone> = { ABERTO: 'relogio', EM_ANDAMENTO: 'andamento', AGUARDANDO: 'pausa', PRONTO: 'pronto', ENCERRADO: 'check', CANCELADO: 'x' };
export function Selo({ status }: { status: Status }) {
  return <span className={`selo selo-${status}`}><Icone nome={ICONE_STATUS[status]} t={15} />{NOME_STATUS[status]}</span>;
}

export function Campo({ rotulo, icone, erro, ...resto }: InputHTMLAttributes<HTMLInputElement> & { rotulo: string; icone?: NomeIcone; erro?: string | undefined }) {
  const id = useId(); const senha = resto.type === 'password'; const [visivel, setVisivel] = useState(false);
  return (
    <div className={`campo${erro ? ' com-erro' : ''}`}>
      {icone && <Icone nome={icone} t={19} />}
      <div><input id={id} placeholder=" " {...resto} type={senha && visivel ? 'text' : resto.type} aria-invalid={!!erro} /><label htmlFor={id}>{rotulo}</label></div>
      {senha && <BotaoIcone icone="olho" nome={visivel ? 'Esconder senha' : 'Mostrar senha'} ativo={visivel} onClick={() => setVisivel(!visivel)} />}
    </div>
  );
}

export function Janela({ aberta, aoFechar, titulo, larga, children, semTopo }: { aberta: boolean; aoFechar: () => void; titulo: string; larga?: boolean; children: ReactNode; semTopo?: boolean }) {
  return (
    <Dialog.Root open={aberta} onOpenChange={(v) => { if (!v) aoFechar(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fundo-janela" />
        <Dialog.Popup className={`janela${larga ? ' janela-larga' : ''}`}>
          {semTopo ? <Dialog.Title className="so-leitor">{titulo}</Dialog.Title> : (
            <header className="janela-topo"><Dialog.Title>{titulo}</Dialog.Title><BotaoIcone icone="x" nome="Fechar" tecla="Esc" onClick={aoFechar} /></header>
          )}
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Vazio({ icone, titulo, children }: { icone: NomeIcone; titulo: string; children?: ReactNode }) {
  return <div className="vazio"><span><Icone nome={icone} t={34} /></span><strong>{titulo}</strong>{children && <p>{children}</p>}</div>;
}

// Recados curtos no pé da tela.
type Recado = { id: number; texto: string; tipo: 'bom' | 'ruim' };
let recados: Recado[] = []; let seq = 0; const ouvintes = new Set<() => void>();
const publicar = (r: Recado[]) => { recados = r; ouvintes.forEach((f) => f()); };
export function avisar(texto: string, tipo: Recado['tipo'] = 'bom') {
  const id = ++seq; publicar([...recados.slice(-2), { id, texto, tipo }]);
  setTimeout(() => publicar(recados.filter((r) => r.id !== id)), tipo === 'ruim' ? 6000 : 3200);
}
export function Recados() {
  const lista = useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => recados);
  return <div className="recados" role="status" aria-live="polite">{lista.map((r) => <div key={r.id} className={`recado recado-${r.tipo}`}><Icone nome={r.tipo === 'bom' ? 'pronto' : 'alerta'} t={18} />{r.texto}</div>)}</div>;
}

/** Atalhos de uma tecla. Não disparam enquanto a pessoa escreve ou com uma janela aberta. */
export function useAtalhos(mapa: Record<string, () => void>) {
  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || alvo.closest('input, textarea, [contenteditable], [role=dialog], [role=menu]')) return;
      const fn = mapa[e.key.toLowerCase()];
      if (fn) { e.preventDefault(); fn(); }
    };
    addEventListener('keydown', ouvir); return () => removeEventListener('keydown', ouvir);
  });
}
