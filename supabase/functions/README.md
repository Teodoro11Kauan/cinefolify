# Edge Functions

| Função | Para quê | Quem chama |
|---|---|---|
| `tmdb` | Proxy do TMDB: esconde a chave, cacheia (memória + tabela `tmdb_cache`) e limita 120 req/min por IP | Apps (mobile, desktop), via `EXPO_PUBLIC_TMDB_PROXY_URL` |
| `tmdb-sync` | Atualiza títulos com mais de 7 dias sem sincronizar e limpa cache vencido | Cron (service role) |

## Publicar

O projeto usa as chaves novas do Supabase (`sb_publishable_...` / `sb_secret_...`), que não são JWT. Por isso as duas funções rodam com `verify_jwt = false` (já configurado em `supabase/config.toml`) e se protegem sozinhas:

- `tmdb`: leitura pública, só caminhos permitidos, 120 req/min por IP
- `tmdb-sync`: só com `Authorization: Bearer <TMDB_SYNC_SECRET>`

```bash
# 1. Migrations (inclui a tabela de cache). Confira antes com --dry-run
supabase db push --remote --dry-run
supabase db push --remote

# 2. Segredos (ficam só no servidor)
supabase secrets set TMDB_API_KEY=<chave v3>          # ou TMDB_READ_TOKEN=<token v4 de leitura>
supabase secrets set TMDB_SYNC_SECRET=<texto aleatório longo>
#   gerar no Git Bash:  openssl rand -hex 32
#   ou no PowerShell:   $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); -join ($b | % { $_.ToString('x2') })
# Só se as chaves antigas (JWT) estiverem desativadas no projeto:
# supabase secrets set SB_SECRET_KEY=<sb_secret_...>

# 3. Deploy (o --no-verify-jwt repete o config.toml, por garantia)
supabase functions deploy tmdb --no-verify-jwt
supabase functions deploy tmdb-sync --no-verify-jwt
```

Depois, nos `.env` dos apps:

```
EXPO_PUBLIC_TMDB_PROXY_URL=https://<project-ref>.supabase.co/functions/v1/tmdb
```

Com o proxy configurado, `EXPO_PUBLIC_TMDB_API_KEY` pode sair do app.

## Testar

```bash
curl -i "https://<project-ref>.supabase.co/functions/v1/tmdb?path=/movie/603" \
  -H "apikey: <publishable key>" -H "Authorization: Bearer <publishable key>"
# Cabeçalho X-Cache: MISS na primeira, HIT/DB nas seguintes

curl -i -X POST "https://<project-ref>.supabase.co/functions/v1/tmdb-sync?limit=5" \
  -H "Authorization: Bearer <TMDB_SYNC_SECRET>"
# {"checked":5,"updated":5,"failed":[],"purgedCache":0}
```

## Agendar o tmdb-sync (todo dia às 4h)

No SQL Editor (precisa das extensões `pg_cron` e `pg_net` ligadas). O segredo fica no Vault do Supabase, nunca no repositório nem no texto do cron:

```sql
-- uma vez: o mesmo valor de TMDB_SYNC_SECRET
select vault.create_secret('<TMDB_SYNC_SECRET>', 'tmdb_sync_secret');

select cron.schedule(
  'tmdb-sync-diario',
  '0 7 * * *', -- 7h UTC = 4h em Brasília
  $$
  select net.http_post(
    url := 'https://<project-ref>.supabase.co/functions/v1/tmdb-sync?limit=60',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'tmdb_sync_secret')
    )
  );
  $$
);
```
