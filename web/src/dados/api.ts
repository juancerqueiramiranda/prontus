import { Aviso, type Fonte } from './fonte';

const biscoito = (nome: string) => document.cookie.split('; ').find((c) => c.startsWith(`${nome}=`))?.slice(nome.length + 1);

async function pedir<T>(caminho: string, metodo = 'GET', corpo?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api${caminho}`, {
      method: metodo,
      credentials: 'same-origin',
      headers: {
        ...(corpo === undefined ? {} : { 'Content-Type': 'application/json' }),
        // Prova que o pedido saiu do próprio site, e não de outra página aberta no navegador.
        ...(metodo === 'GET' ? {} : { 'X-XSRF-TOKEN': decodeURIComponent(biscoito('XSRF-TOKEN') ?? '') }),
      },
      ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
    });
  } catch {
    throw new Aviso('Sem conexão com o servidor. Confira a internet e tente de novo.');
  }
  if (!r.ok) {
    const erro = (await r.json().catch(() => null)) as { mensagem?: string } | null;
    throw Object.assign(new Aviso(erro?.mensagem ?? 'Não deu certo agora. Tente de novo em instantes.'), { status: r.status });
  }
  return (r.status === 204 ? undefined : await r.json()) as T;
}

export const fonteApi: Fonte = {
  demonstracao: false,
  eu: () => pedir('/eu').catch((e: { status?: number }) => { if (e.status === 401) return null; throw e; }) as never,
  entrar: async (login, senha) => { await pedir('/eu').catch(() => null); return pedir('/entrar', 'POST', { login, senha }); },
  cadastrar: async (p) => { await pedir('/eu').catch(() => null); return pedir('/cadastro', 'POST', p); },
  sair: () => pedir('/sair', 'POST'),
  trocarSenha: (atual, nova) => pedir('/eu/senha', 'POST', { atual, nova }),
  chamados: () => pedir('/chamados'),
  chamado: (id) => pedir(`/chamados/${id}`),
  abrir: (novo) => pedir('/chamados', 'POST', novo),
  agir: (id, acao, versao, texto) => pedir(`/chamados/${id}/acoes`, 'POST', { acao, versao, texto }),
  priorizar: (id, prioridade, prazo, versao) => pedir(`/chamados/${id}/prioridade`, 'PUT', { prioridade, prazo, versao }),
  designar: (id, tecnicoId, versao) => pedir(`/chamados/${id}/tecnico`, 'PUT', { tecnicoId, versao }),
  comentar: (id, texto, interno) => pedir(`/chamados/${id}/comentarios`, 'POST', { texto, interno }),
  salas: () => pedir('/salas'),
  criarSalas: (salas) => pedir('/salas', 'POST', { salas }),
  mudarSalas: (ids, para) => pedir('/salas', 'PATCH', { ids, ...para }),
  apagarSalas: (ids) => pedir('/salas/apagar', 'POST', { ids }),
  registrarRonda: (salaId, tudoCerto) => pedir(`/salas/${salaId}/rondas`, 'POST', { tudoCerto }),
  ajustes: () => pedir('/ajustes'),
  mudarAjustes: (a) => pedir('/ajustes', 'PUT', a),
  equipe: () => pedir('/equipe'),
  categorias: () => pedir('/categorias'),
  usuarios: () => pedir('/usuarios'),
  criarUsuario: (p) => pedir('/usuarios', 'POST', p),
  mudarUsuario: (id, m) => pedir(`/usuarios/${id}`, 'PATCH', m),
  redefinirSenha: (id, nova) => pedir(`/usuarios/${id}/senha`, 'PUT', { nova }),
};
