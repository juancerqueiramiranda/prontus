import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext } from 'react';
import { useAvisosLigados } from './avisos';
import { Aviso, fonte } from './dados';
import type { Sala, Usuario } from './dominio';
import { ordemDasSalas } from './lugares';
import { avisar } from './ui/basicos';

export const Sessao = createContext<Usuario | null>(null);
export const useEu = () => useContext(Sessao)!;

const vivo = { refetchInterval: fonte.demonstracao ? (false as const) : 15_000 };
/** Com a aba escondida, só continua procurando novidade para quem ligou os avisos do navegador. */
export const useChamados = () => { const avisos = useAvisosLigados(); return useQuery({ queryKey: ['chamados'], queryFn: fonte.chamados, ...vivo, refetchIntervalInBackground: avisos }); };
export const useChamado = (id: number) => useQuery({ queryKey: ['chamado', id], queryFn: () => fonte.chamado(id), retry: false, ...vivo });
const emOrdem = (salas: Sala[]) => [...salas].sort(ordemDasSalas);
export const useSalas = () => useQuery({ queryKey: ['salas'], queryFn: fonte.salas, select: emOrdem });
export const useAjustes = () => useQuery({ queryKey: ['ajustes'], queryFn: fonte.ajustes });
export const useEquipe = (ligada: boolean) => useQuery({ queryKey: ['equipe'], queryFn: fonte.equipe, enabled: ligada });
export const useCategorias = () => useQuery({ queryKey: ['categorias'], queryFn: fonte.categorias, staleTime: Infinity });
export const useUsuarios = () => useQuery({ queryKey: ['usuarios'], queryFn: fonte.usuarios });

/** Faz a mudança, atualiza as telas e mostra o erro com as palavras que vieram da regra. */
export function useMudar<A, R = void>(fn: (a: A) => Promise<R>, aoDarCerto?: (r: R, a: A) => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (r, a) => { aoDarCerto?.(r, a); await qc.invalidateQueries(); },
    onError: (e) => { avisar(e instanceof Aviso ? e.message : 'Não deu certo agora. Tente de novo.', 'ruim'); void qc.invalidateQueries(); },
  });
}
