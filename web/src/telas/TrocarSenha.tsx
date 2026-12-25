import { useState } from 'react';
import { useMudar } from '../consultas';
import { fonte } from '../dados';
import { avisar, Botao, Campo, Janela } from '../ui/basicos';

export function TrocarSenha({ aoFechar }: { aoFechar: () => void }) {
  const [atual, setAtual] = useState(''); const [nova, setNova] = useState('');
  const trocar = useMudar(() => fonte.trocarSenha(atual, nova), () => { avisar('Senha trocada. Nos outros aparelhos, entre de novo.'); aoFechar(); });
  const curta = nova.length > 0 && nova.length < 8;
  return (
    <Janela aberta titulo="Trocar senha" aoFechar={aoFechar}>
      <form className="janela-corpo" onSubmit={(e) => { e.preventDefault(); trocar.mutate(undefined); }}>
        <Campo rotulo="Senha atual" type="password" autoFocus autoComplete="current-password" maxLength={72} value={atual} onChange={(e) => setAtual(e.target.value)} />
        <Campo rotulo="Senha nova (8 caracteres ou mais)" type="password" autoComplete="new-password" maxLength={72} value={nova} onChange={(e) => setNova(e.target.value)} erro={curta ? 'curta' : undefined} />
        <div className="janela-pe"><Botao tipo="suave" onClick={aoFechar}>Voltar</Botao><Botao type="submit" disabled={!atual || nova.length < 8 || trocar.isPending}>Trocar senha</Botao></div>
      </form>
    </Janela>
  );
}
