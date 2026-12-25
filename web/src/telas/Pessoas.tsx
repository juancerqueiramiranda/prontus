import { Menu } from '@base-ui/react/menu';
import { Switch } from '@base-ui/react/switch';
import { useState } from 'react';
import { useAjustes, useEu, useMudar, useUsuarios } from '../consultas';
import { fonte } from '../dados';
import { NOME_PERFIL, primeiroNome, type Perfil, type Usuario } from '../dominio';
import { Avatar, Botao, Campo, Dica, Janela, avisar } from '../ui/basicos';
import { Capsulas } from '../ui/Gota';
import { Icone } from '../ui/Icone';

const PERFIS: Perfil[] = ['SOLICITANTE', 'TECNICO', 'ADMIN'];
export function Pessoas() {
  const eu = useEu(); const { data = [] } = useUsuarios(); const [nova, setNova] = useState(false); const [esqueceu, setEsqueceu] = useState<Usuario | null>(null);
  const mudar = useMudar(({ id, m }: { id: number; nome: string; m: { perfil?: Perfil; ativo?: boolean } }) => fonte.mudarUsuario(id, m), (_r, { nome, m }) => avisar(m.perfil ? `${nome} agora é ${NOME_PERFIL[m.perfil].toLowerCase()}.` : `Acesso de ${nome} ${m.ativo ? 'liberado' : 'bloqueado'}.`));
  return (
    <section className="painel pagina">
      <header className="pagina-topo"><div><h1>Pessoas</h1><p>Só quem está aqui consegue entrar.</p></div><Botao icone="mais" onClick={() => setNova(true)}>Nova pessoa</Botao></header>
      <TimeDeTi />
      <ul className="pessoas">
        {data.map((u) => (
          <li key={u.id} className={u.ativo ? '' : 'sem-acesso'}>
            <Avatar pessoa={u} t={44} dica={false} /><span className="linha-texto"><strong>{u.nome}{u.id === eu.id && <em>você</em>}</strong><span>{u.login}</span></span>
            <Menu.Root>
              <Menu.Trigger className="escolher" disabled={u.id === eu.id} aria-label={`${NOME_PERFIL[u.perfil]}: perfil e senha de ${u.nome}`}>{NOME_PERFIL[u.perfil]}<Icone nome="baixo" t={16} /></Menu.Trigger>
              <Menu.Portal><Menu.Positioner sideOffset={6} align="end" className="menu-lugar"><Menu.Popup className="menu"><Menu.RadioGroup value={u.perfil} onValueChange={(p) => mudar.mutate({ id: u.id, nome: primeiroNome(u.nome), m: { perfil: p as Perfil } })}>
                {PERFIS.map((p) => <Menu.RadioItem key={p} value={p} closeOnClick className="menu-item">{NOME_PERFIL[p]}<Menu.RadioItemIndicator className="menu-check"><Icone nome="check" t={17} /></Menu.RadioItemIndicator></Menu.RadioItem>)}
              </Menu.RadioGroup>{!fonte.demonstracao && <Menu.Item className="menu-item" onClick={() => setEsqueceu(u)}><Icone nome="cadeado" t={19} />Redefinir senha</Menu.Item>}</Menu.Popup></Menu.Positioner></Menu.Portal>
            </Menu.Root>
            <Dica texto={u.ativo ? 'Pode entrar' : 'Sem acesso'}><Switch.Root className="chave" checked={u.ativo} disabled={u.id === eu.id} aria-label={`Acesso de ${u.nome}`} onCheckedChange={(ativo) => mudar.mutate({ id: u.id, nome: primeiroNome(u.nome), m: { ativo } })}><Switch.Thumb className="chave-bola" /></Switch.Root></Dica>
          </li>
        ))}
      </ul>
      {nova && <NovaPessoa aoFechar={() => setNova(false)} />}
      {esqueceu && <RedefinirSenha pessoa={esqueceu} aoFechar={() => setEsqueceu(null)} />}
    </section>
  );
}
/** Desligado, cada técnico só assume para si. Ligado, a equipe designa e passa chamado de um para o outro. */
function TimeDeTi() {
  const { data } = useAjustes();
  const mudar = useMudar((timeDeTi: boolean) => fonte.mudarAjustes({ timeDeTi }), (_r, ligado) => avisar(ligado ? 'Time de TI ligado.' : 'Time de TI desligado.'));
  return (
    <div className="time-de-ti">
      <span className="peca"><Icone nome="pessoas" t={22} peso="duo" /></span>
      <div><strong>Time de TI</strong><p>{data?.timeDeTi ? 'Técnicos e admins designam quem cuida de cada chamado e passam de um para o outro.' : 'Ligue se a TI é uma equipe. Ela passa a designar quem cuida de cada chamado.'}</p></div>
      <Switch.Root className="chave" checked={!!data?.timeDeTi} disabled={!data || mudar.isPending} aria-label="Time de TI" onCheckedChange={(v) => mudar.mutate(v)}><Switch.Thumb className="chave-bola" /></Switch.Root>
    </div>
  );
}
function RedefinirSenha({ pessoa, aoFechar }: { pessoa: Usuario; aoFechar: () => void }) {
  const [senha, setSenha] = useState(''); const nome = primeiroNome(pessoa.nome);
  const redefinir = useMudar(() => fonte.redefinirSenha(pessoa.id, senha), () => { avisar(`Senha de ${nome} redefinida.`); aoFechar(); });
  const curta = senha.length > 0 && senha.length < 8;
  return (
    <Janela aberta titulo={`Nova senha para ${nome}`} aoFechar={aoFechar}>
      <form className="janela-corpo" onSubmit={(e) => { e.preventDefault(); redefinir.mutate(undefined); }}>
        <p>Passe esta senha para {nome}. Ao entrar, dá para trocar em Sua conta, Trocar senha.</p>
        <Campo rotulo="Senha provisória (mínimo 8)" type="password" autoFocus autoComplete="new-password" maxLength={72} value={senha} onChange={(e) => setSenha(e.target.value)} erro={curta ? 'curta' : undefined} />
        <div className="janela-pe"><Botao tipo="suave" onClick={aoFechar}>Voltar</Botao><Botao type="submit" disabled={senha.length < 8 || redefinir.isPending}>Redefinir senha</Botao></div>
      </form>
    </Janela>
  );
}
function NovaPessoa({ aoFechar }: { aoFechar: () => void }) {
  const [nome, setNome] = useState(''); const [login, setLogin] = useState(''); const [senha, setSenha] = useState(''); const [perfil, setPerfil] = useState<Perfil>('SOLICITANTE');
  const criar = useMudar(() => fonte.criarUsuario({ nome, login, senha, perfil }), () => { avisar(`${primeiroNome(nome)} já pode entrar.`); aoFechar(); });
  const curta = senha.length > 0 && senha.length < 8;
  return (
    <Janela aberta titulo="Nova pessoa" aoFechar={aoFechar}>
      <form className="janela-corpo" onSubmit={(e) => { e.preventDefault(); criar.mutate(undefined); }}>
        <Campo rotulo="Nome completo" autoFocus maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} />
        <Campo rotulo="Usuário para entrar" autoCapitalize="none" autoComplete="off" maxLength={60} value={login} onChange={(e) => setLogin(e.target.value)} />
        <Campo rotulo="Primeira senha (8 letras ou mais)" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} erro={curta ? 'curta' : undefined} />
        <Capsulas nome="Perfil" valor={perfil} aoMudar={setPerfil} opcoes={PERFIS.map((p) => ({ valor: p, rotulo: NOME_PERFIL[p] }))} className="cheia" />
        <div className="janela-pe"><Botao tipo="suave" onClick={aoFechar}>Voltar</Botao><Botao type="submit" disabled={!nome.trim() || !login.trim() || senha.length < 8 || criar.isPending}>Criar acesso</Botao></div>
      </form>
    </Janela>
  );
}
