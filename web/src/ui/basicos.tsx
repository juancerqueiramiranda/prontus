import { Dialog } from '@base-ui/react/dialog';
import { Tooltip } from '@base-ui/react/tooltip';
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactElement, type ReactNode } from 'react';
import { iniciais, type Pessoa, type Status } from '../dominio';
import { Campainha, Icone, type NomeIcone } from './Icone';

/** Texto que aparece ao passar o mouse ou focar pelo teclado. */
export function Dica({ texto, tecla, lado = 'bottom', classe = '', children }: { texto: string; tecla?: string; lado?: 'top' | 'right' | 'bottom' | 'left'; classe?: string; children: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner side={lado} sideOffset={8} className={`dica-lugar ${classe}`}>
          <Tooltip.Popup className="dica">{texto}{tecla && <kbd>{tecla}</kbd>}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

type BotaoProps = ButtonHTMLAttributes<HTMLButtonElement> & { icone?: NomeIcone; tipo?: 'cheio' | 'suave' | 'pronto'; grande?: boolean };
export function Botao({ icone, tipo = 'cheio', grande, className = '', children, ...resto }: BotaoProps) {
  return (
    <button type="button" className={`botao botao-${tipo}${grande ? ' botao-grande' : ''} ${className}`} {...resto}>
      {icone && <Icone nome={icone} t={grande ? 21 : 18} />}<span>{children}</span>
    </button>
  );
}

/** Botão que abre um chamado: a campainha dentro dele toca quando a pessoa aperta. */
export function BotaoCampainha({ t = 22, className = '', onClick, children, ...resto }: ButtonHTMLAttributes<HTMLButtonElement> & { t?: number }) {
  const [toque, setToque] = useState(0);
  return (
    <button type="button" className={`com-campainha ${className}`} onClick={(e) => { setToque((n) => n + 1); onClick?.(e); }} {...resto}>
      <Campainha key={toque} t={t} tocando={toque > 0} />{children}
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

/** O desenho de cada situação. A cor vem da classe sit-..., e o nome sempre vai junto. */
export const ICONE_STATUS: Record<Status, NomeIcone> = { ABERTO: 'aberto', EM_ANDAMENTO: 'andamento', AGUARDANDO: 'pausa', PRONTO: 'pronto', ENCERRADO: 'encerrado', CANCELADO: 'cancelado' };

export function Campo({ rotulo, icone, erro, ...resto }: InputHTMLAttributes<HTMLInputElement> & { rotulo: string; icone?: NomeIcone; erro?: string | undefined }) {
  const id = useId(); const senha = resto.type === 'password'; const [visivel, setVisivel] = useState(false);
  return (
    <div className={`campo${erro ? ' com-erro' : ''}`}>
      {icone && <Icone nome={icone} t={19} />}
      <div><input id={id} placeholder=" " {...resto} type={senha && visivel ? 'text' : resto.type} aria-invalid={!!erro} /><label htmlFor={id}>{rotulo}</label></div>
      {senha && <BotaoIcone icone={visivel ? 'olhoFechado' : 'olho'} nome={visivel ? 'Esconder senha' : 'Mostrar senha'} ativo={visivel} onClick={() => setVisivel(!visivel)} />}
    </div>
  );
}

export function Janela({ aberta, aoFechar, titulo, larga, children, semTopo }: { aberta: boolean; aoFechar: () => void; titulo: string; larga?: boolean; children: ReactNode; semTopo?: boolean }) {
  // Sem isto o foco cairia no X, e a dica "Fechar" abriria sozinha junto com a janela.
  const caixa = useRef<HTMLDivElement>(null);
  const foco = () => caixa.current?.querySelector<HTMLElement>('.janela-corpo input, .janela-corpo textarea, .comando input') ?? caixa.current;
  return (
    <Dialog.Root open={aberta} onOpenChange={(v) => { if (!v) aoFechar(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fundo-janela" />
        <Dialog.Popup ref={caixa} initialFocus={foco} className={`janela${larga ? ' janela-larga' : ''}`}>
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
  return <div className="vazio"><span><Icone nome={icone} t={30} /></span><strong>{titulo}</strong>{children && <p>{children}</p>}</div>;
}

// Recados curtos no alto da tela.
type Recado = { id: number; texto: string; tipo: 'bom' | 'ruim' | 'aviso'; abrir?: (() => void) | undefined };
const fechar = (id: number) => publicar(recados.filter((r) => r.id !== id));
let recados: Recado[] = []; let seq = 0; const ouvintes = new Set<() => void>();
const publicar = (r: Recado[]) => { recados = r; ouvintes.forEach((f) => f()); };
/** Com "abrir", o recado vira um botão que leva até o chamado, e fica mais tempo na tela. */
export function avisar(texto: string, tipo: Recado['tipo'] = 'bom', abrir?: () => void) {
  const id = ++seq; publicar([...recados.slice(-2), { id, texto, tipo, abrir }]);
  setTimeout(() => fechar(id), tipo === 'aviso' ? 9000 : tipo === 'ruim' ? 6000 : 3200);
}
export function Recados() {
  const lista = useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => recados);
  return <div className="recados" role="status" aria-live="polite">{lista.map((r) => (r.abrir
    ? <button key={r.id} type="button" className="recado recado-aviso" onClick={() => { fechar(r.id); r.abrir?.(); }}><Icone nome="campainha" t={18} />{r.texto}</button>
    : <div key={r.id} className={`recado recado-${r.tipo}`}><Icone nome={r.tipo === 'bom' ? 'pronto' : 'alerta'} t={18} />{r.texto}</div>))}</div>;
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
