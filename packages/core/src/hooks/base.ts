import { useMutation, useQuery, type UseMutationOptions, type UseQueryOptions } from '@tanstack/react-query';

// Recebe `unknown` e faz cast para T (vários selects usam embeds/aliases que
// o tipo gerado não descreve bem).
export type SupabaseResult = PromiseLike<{ data: unknown; error: any }>;

export function useSupabaseQuery<T>(
  key: readonly unknown[],
  queryFn: () => SupabaseResult,
  options?: Omit<UseQueryOptions<T, Error>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await queryFn();
      if (error) throw error;
      return data as T;
    },
    ...options,
  });
}

export function useSupabaseMutation<T, TVariables, TContext = unknown>(
  mutationFn: (vars: TVariables) => SupabaseResult,
  options?: Omit<UseMutationOptions<T, Error, TVariables, TContext>, 'mutationFn'>
) {
  return useMutation<T, Error, TVariables, TContext>({
    mutationFn: async (vars: TVariables) => {
      const { data, error } = await mutationFn(vars);
      if (error) throw error;
      return data as T;
    },
    ...options,
  });
}

/**
 * Desiste depois de `ms`: sem isso, uma conexão que morre no meio deixa o
 * botão girando para sempre (e segura a fila de gravações).
 */
export async function withTimeout<T>(run: (signal: AbortSignal) => PromiseLike<T>, ms = 20000): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('A conexão demorou demais para responder. Tente de novo.'));
      controller.abort();
    }, ms);
  });
  try {
    return await Promise.race([run(controller.signal), expired]);
  } finally {
    clearTimeout(timer);
  }
}

/** UUID que nunca existe: filtra embeds de "meus likes" quando ninguém está logado. */
export const NIL_UUID = '00000000-0000-0000-0000-000000000000';

/** Converte o embed `my_likes` ([] ou [{id}]) em `user_like: boolean`. */
export function withUserLike<T extends Record<string, unknown>>(rows: T[] | null | undefined) {
  return (rows ?? []).map(({ my_likes, ...r }) => ({
    ...r,
    user_like: Array.isArray(my_likes) && my_likes.length > 0,
  }));
}
