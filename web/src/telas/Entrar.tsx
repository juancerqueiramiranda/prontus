import { useState, type FormEvent } from 'react';
import { useMudar } from '../consultas';
import { fonte } from '../dados';
import { NOME_PERFIL, primeiroNome, type Perfil } from '../dominio';
import { tocarCampainha } from '../som';
import { Avatar, Botao, Campo } from '../ui/basicos';
import { Campainha } from '../ui/Icone';

const EXEMPLOS: { id: number; nome: string; login: string; perfil: Perfil; faz: string }[] = [
  { id: 1, nome: 'Marina Alves', login: 'marina', perfil: 'SOLICITANTE', faz: 'abre chamados' },
  { id: 2, nome: 'Rafael Dias', login: 'rafael', perfil: 'TECNICO', faz: 'atende a fila' },
  { id: 3, nome: 'Helena Prado', login: 'helena', perfil: 'ADMIN', faz: 'cuida de tudo' },
];

export function Entrar() {
  const [login, setLogin] = useState(''); const [senha, setSenha] = useState(''); const [toque, setToque] = useState(0);
  const entrar = useMudar((d: { login: string; senha: string }) => fonte.entrar(d.login, d.senha));
  const enviar = (e: FormEvent) => { e.preventDefault(); entrar.mutate({ login, senha }); };
  const tocar = () => { tocarCampainha(); setToque(Date.now()); };
  return (
    <main className="entrar">
      <section className="entrar-marca">
        <p className="marca-nome">prontus</p>
        <button type="button" className="entrar-sino" onClick={tocar} aria-label="Tocar a campainha"><Campainha key={toque} t={300} tocando={toque > 0} /></button>
        <h1>Deu problema na sala? Toca aqui.</h1>
      </section>
      <section className="entrar-porta">
        <div>
          <h2>Entrar</h2>
          {fonte.demonstracao && (
            <div className="exemplos">
              <p>Demonstração: escolha quem você quer ser.</p>
              {EXEMPLOS.map((p) => (
                <button key={p.id} type="button" onClick={() => entrar.mutate({ login: p.login, senha: 'demo' })}>
                  <Avatar pessoa={p} t={40} dica={false} /><span><strong>{primeiroNome(p.nome)}</strong>{NOME_PERFIL[p.perfil]}, {p.faz}</span>
                </button>
              ))}
            </div>
          )}
          {fonte.demonstracao && <p className="ou">Ou entre com usuário e senha</p>}
          <form onSubmit={enviar}>
            <Campo rotulo="Usuário" icone="pessoas" autoComplete="username" autoCapitalize="none" value={login} onChange={(e) => setLogin(e.target.value)} />
            <Campo rotulo="Senha" icone="cadeado" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
            <Botao type="submit" grande disabled={!login || !senha || entrar.isPending}>{entrar.isPending ? 'Entrando...' : 'Entrar'}</Botao>
          </form>
        </div>
      </section>
    </main>
  );
}
