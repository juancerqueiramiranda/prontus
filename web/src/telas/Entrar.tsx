import { useState } from 'react';
import { useMudar } from '../consultas';
import { abrirDemonstracao, fonte, sairDaDemonstracao, visitando } from '../dados';
import { NOME_PERFIL, primeiroNome, type Perfil } from '../dominio';
import { tocarCampainha } from '../som';
import { Avatar, avisar, Botao, Campo } from '../ui/basicos';
import { Icone } from '../ui/Icone';
import { MarcaGrande } from '../ui/MarcaGrande';

const EXEMPLOS: { id: number; nome: string; login: string; perfil: Perfil; faz: string }[] = [
  { id: 1, nome: 'Marina Alves', login: 'marina', perfil: 'SOLICITANTE', faz: 'abre chamados' },
  { id: 2, nome: 'Rafael Dias', login: 'rafael', perfil: 'TECNICO', faz: 'atende a fila' },
  { id: 3, nome: 'Helena Prado', login: 'helena', perfil: 'ADMIN', faz: 'cuida de tudo' },
];

export function Entrar() {
  const [toque, setToque] = useState(0); const [nova, setNova] = useState(false);
  const entrar = useMudar((d: { login: string; senha: string }) => fonte.entrar(d.login, d.senha));
  const tocar = () => { tocarCampainha(0.12); setToque((n) => n + 1); };
  return (
    <main className="entrar">
      <section className="entrar-marca">
        <h1 className="so-leitor">Prontus</h1>
        <button type="button" onClick={tocar} aria-label="Tocar a campainha"><MarcaGrande key={toque} tocando={toque > 0} /></button>
      </section>
      <section className="entrar-porta">
        <div>
          <h2>{visitando ? 'Demonstração' : nova ? 'Criar conta' : 'Entrar'}</h2>
          {fonte.demonstracao && !nova && (
            <div className="exemplos">
              <p>{visitando ? 'Escolha quem você quer ser. Dá para trocar depois.' : 'Demonstração: escolha quem você quer ser.'}</p>
              {EXEMPLOS.map((p) => (
                <button key={p.id} type="button" onClick={() => entrar.mutate({ login: p.login, senha: 'demo' })}>
                  <Avatar pessoa={p} t={36} dica={false} /><span><strong>{primeiroNome(p.nome)}</strong>{NOME_PERFIL[p.perfil]}, {p.faz}</span>
                </button>
              ))}
            </div>
          )}
          {visitando ? <div className="entrar-troca"><span>Nada daqui vai para o sistema de verdade.</span><Botao tipo="suave" onClick={sairDaDemonstracao}>Voltar para a entrada</Botao></div> : <>
          {fonte.demonstracao && !nova && <p className="ou">Ou entre com usuário e senha</p>}
          {nova ? <NovaConta /> : <ComSenha entrando={entrar.isPending} aoEntrar={(login, senha) => entrar.mutate({ login, senha })} />}
          <div className="entrar-troca">
            <span>{nova ? 'Já tem conta?' : 'Primeira vez aqui?'}</span>
            <Botao tipo="suave" onClick={() => setNova(!nova)}>{nova ? 'Voltar para a entrada' : 'Criar conta'}</Botao>
          </div>
          {!fonte.demonstracao && !nova && <button type="button" className="testar" onClick={abrirDemonstracao}><Icone nome="olho" t={22} /><span><strong>Testar sem criar conta</strong>Veja como solicitante, técnico ou admin, com dados de exemplo</span></button>}
          </>}
        </div>
      </section>
    </main>
  );
}

function ComSenha({ entrando, aoEntrar }: { entrando: boolean; aoEntrar: (login: string, senha: string) => void }) {
  const [login, setLogin] = useState(''); const [senha, setSenha] = useState('');
  return (
    <form onSubmit={(e) => { e.preventDefault(); aoEntrar(login, senha); }}>
      <Campo rotulo="Usuário" icone="pessoa" autoComplete="username" autoCapitalize="none" value={login} onChange={(e) => setLogin(e.target.value)} />
      <Campo rotulo="Senha" icone="cadeado" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
      <Botao type="submit" grande disabled={!login || !senha || entrando}>{entrando ? 'Entrando...' : 'Entrar'}</Botao>
    </form>
  );
}

function NovaConta() {
  const [nome, setNome] = useState(''); const [login, setLogin] = useState(''); const [senha, setSenha] = useState('');
  const criar = useMudar(() => fonte.cadastrar({ nome, login, senha }), (u) => avisar(`Conta criada. Oi, ${primeiroNome(u.nome)}!`));
  const curta = senha.length > 0 && senha.length < 8;
  return (
    <form onSubmit={(e) => { e.preventDefault(); criar.mutate(undefined); }}>
      <Campo rotulo="Nome completo" autoFocus autoComplete="name" maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} />
      <Campo rotulo="Usuário para entrar" icone="pessoa" autoComplete="username" autoCapitalize="none" maxLength={60} value={login} onChange={(e) => setLogin(e.target.value)} />
      <Campo rotulo="Senha (8 caracteres ou mais)" icone="cadeado" type="password" autoComplete="new-password" maxLength={72} value={senha} onChange={(e) => setSenha(e.target.value)} erro={curta ? 'curta' : undefined} />
      <Botao type="submit" grande disabled={!nome.trim() || !login.trim() || senha.length < 8 || criar.isPending}>{criar.isPending ? 'Criando...' : 'Criar conta'}</Botao>
    </form>
  );
}
