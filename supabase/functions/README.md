# Edge Functions

| Função | Para quê | Quem chama |
|---|---|---|
| `tmdb` | Proxy do TMDB: esconde a chave, cacheia (memória + tabela `tmdb_cache`) e limita 120 req/min por IP | Apps (mobile, desktop), via `EXPO_PUBLIC_TMDB_PROXY_URL` |
| `tmdb-sync` | Atualiza títulos com mais de 7 dias sem sincronizar e limpa cache vencido | Cron (service role) |

## Publicar

```bash
# 1. Migration da tabela de cache (junto com as outras)
supabase db push

# 2. Chave do TMDB só no servidor (use uma das duas)
supabase secrets set TMDB_API_KEY=<chave v3>
supabase secrets set TMDB_READ_TOKEN=<token v4 de leitura>

# 3. Deploy
supabase functions deploy tmdb
supabase functions deploy tmdb-sync
```

Depois, nos `.env` dos apps:

```
EXPO_PUBLIC_TMDB_PROXY_URL=https://<project-ref>.supabase.co/functions/v1/tmdb
```

Com o proxy configurado, `EXPO_PUBLIC_TMDB_API_KEY` pode sair do app.

## Testar

```bash
curl "https://<project-ref>.supabase.co/functions/v1/tmdb?path=/movie/603" \
  -H "apikey: $ANON_KEY" -H "Authorization: Bearer $ANON_KEY"
# Cabeçalho X-Cache: MISS na primeira, HIT/DB nas seguintes
```

## Agendar o tmdb-sync (todo dia às 4h)

No SQL Editor (precisa das extensões `pg_cron` e `pg_net` ligadas):

```sql
select cron.schedule(
  'tmdb-sync-diario',
  '0 7 * * *', -- 7h UTC = 4h em Brasília
  $$
  select net.http_post(
    url := 'https://<project-ref>.supabase.co/functions/v1/tmdb-sync?limit=60',
    headers := jsonb_build_object('Authorization', 'Bearer ' || '<service-role-key>')
  );
  $$
);
```

A service role key não deve ir para o repositório: cole direto no SQL Editor ou guarde no Vault do Supabase.
