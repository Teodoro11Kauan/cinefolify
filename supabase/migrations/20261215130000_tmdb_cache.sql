-- Cache do proxy do TMDB (Edge Function `tmdb`).
-- Só a service role (a função) lê e grava: RLS ligado e nenhuma policy.

CREATE TABLE IF NOT EXISTS public.tmdb_cache (
  key TEXT PRIMARY KEY,
  body JSONB NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.tmdb_cache IS 'Respostas do TMDB guardadas pela Edge Function tmdb (path+query normalizados como chave).';

CREATE INDEX IF NOT EXISTS idx_tmdb_cache_expires ON public.tmdb_cache (expires_at);

ALTER TABLE public.tmdb_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tmdb_cache FROM anon, authenticated;
