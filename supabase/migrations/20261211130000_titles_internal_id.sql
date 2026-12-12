-- ============================================================================
-- ADR-015: id interno em `titles` + tmdb_id separado
-- ----------------------------------------------------------------------------
-- O TMDB numera filmes e séries separadamente (filme 1399 ≠ série 1399), mas
-- titles.id era o próprio id do TMDB. Agora:
--   - titles.id      = id interno (sequence), continua sendo o alvo das FKs
--   - titles.tmdb_id = id no TMDB, único por (type, tmdb_id)
-- As FKs de user_titles/reviews/theories não mudam: os registros existentes
-- mantêm o id atual (que era o tmdb_id) e ganham tmdb_id = id.
-- ============================================================================

ALTER TABLE titles ADD COLUMN tmdb_id BIGINT;
UPDATE titles SET tmdb_id = id;
ALTER TABLE titles ALTER COLUMN tmdb_id SET NOT NULL;
ALTER TABLE titles ADD CONSTRAINT titles_type_tmdb_id_key UNIQUE (type, tmdb_id);

-- Ids novos começam bem acima de qualquer id do TMDB já gravado,
-- para não confundir os dois em logs/debug.
CREATE SEQUENCE titles_id_seq OWNED BY titles.id;
SELECT setval('titles_id_seq', greatest(100000000, coalesce((SELECT max(id) FROM titles), 0) + 1), false);
ALTER TABLE titles ALTER COLUMN id SET DEFAULT nextval('titles_id_seq');

COMMENT ON COLUMN titles.id IS 'id interno (alvo das FKs). Não é o id do TMDB.';
COMMENT ON COLUMN titles.tmdb_id IS 'id no TMDB; único junto com type';

-- ----------------------------------------------------------------------------
-- upsert_title: agora casa por (type, tmdb_id)
-- O payload manda tmdb_id; um `id` no payload é ignorado.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.upsert_title(p_title JSONB)
RETURNS titles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result titles;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  INSERT INTO titles AS t (
    tmdb_id, type, title, original_title, overview, poster_path, backdrop_path, genres,
    release_date, first_air_date, last_air_date, vote_average, vote_count, popularity,
    status, number_of_seasons, number_of_episodes, episode_run_time, networks,
    production_countries, spoken_languages, origin_country, external_ids, seasons
  )
  SELECT
    r.tmdb_id, r.type, r.title, r.original_title, r.overview, r.poster_path, r.backdrop_path, coalesce(r.genres, '[]'),
    -- popularity é NUMERIC(6,2) e o TMDB passa de 9999 em títulos em alta
    r.release_date, r.first_air_date, r.last_air_date, r.vote_average, r.vote_count, LEAST(r.popularity, 9999.99),
    r.status, r.number_of_seasons, r.number_of_episodes, r.episode_run_time, coalesce(r.networks, '[]'),
    coalesce(r.production_countries, '[]'), coalesce(r.spoken_languages, '[]'), r.origin_country,
    coalesce(r.external_ids, '{}'), coalesce(r.seasons, '[]')
  FROM jsonb_populate_record(NULL::titles, p_title - 'id') r
  ON CONFLICT (type, tmdb_id) DO UPDATE SET
    title = EXCLUDED.title,
    original_title = EXCLUDED.original_title,
    overview = EXCLUDED.overview,
    poster_path = EXCLUDED.poster_path,
    backdrop_path = EXCLUDED.backdrop_path,
    genres = EXCLUDED.genres,
    release_date = EXCLUDED.release_date,
    first_air_date = EXCLUDED.first_air_date,
    last_air_date = EXCLUDED.last_air_date,
    vote_average = EXCLUDED.vote_average,
    vote_count = EXCLUDED.vote_count,
    popularity = EXCLUDED.popularity,
    status = EXCLUDED.status,
    number_of_seasons = EXCLUDED.number_of_seasons,
    number_of_episodes = EXCLUDED.number_of_episodes,
    episode_run_time = EXCLUDED.episode_run_time,
    networks = EXCLUDED.networks,
    production_countries = EXCLUDED.production_countries,
    spoken_languages = EXCLUDED.spoken_languages,
    origin_country = EXCLUDED.origin_country,
    external_ids = EXCLUDED.external_ids,
    seasons = EXCLUDED.seasons
  RETURNING * INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_title(JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.upsert_title(JSONB) TO authenticated;

-- get_feed passa a expor tmdb_id em `titles`, para o app montar a rota
CREATE OR REPLACE FUNCTION public.get_feed(p_user_id UUID, p_limit INT DEFAULT 50)
RETURNS SETOF JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH authors AS (
    SELECT following_id AS id FROM follows WHERE follower_id = p_user_id
    UNION SELECT p_user_id
  ),
  items AS (
    SELECT
      r.id, 'review'::text AS type, r.created_at, r.user_id, r.title_id,
      r.content, NULL::text AS markdown_content, NULL::jsonb AS canvas_json, NULL::text AS theory_type, NULL::text AS name,
      r.rating_overall, r.rating_criteria, r.spoilers,
      coalesce(r.likes_count, 0) AS likes_count, coalesce(r.comments_count, 0) AS comments_count,
      EXISTS (SELECT 1 FROM likes l WHERE l.review_id = r.id AND l.user_id = p_user_id) AS user_like
    FROM reviews r
    WHERE r.user_id IN (SELECT id FROM authors)
    UNION ALL
    SELECT
      t.id, 'theory', t.created_at, t.user_id, t.title_id,
      NULL, t.markdown_content, t.canvas_json, t.type::text, t.name,
      NULL, NULL, NULL,
      (SELECT count(*) FROM likes l WHERE l.theory_id = t.id),
      (SELECT count(*) FROM comments c WHERE c.theory_id = t.id),
      EXISTS (SELECT 1 FROM likes l WHERE l.theory_id = t.id AND l.user_id = p_user_id)
    FROM theories t
    WHERE t.user_id IN (SELECT id FROM authors)
  )
  SELECT to_jsonb(i) || jsonb_build_object(
    'user',   (SELECT jsonb_build_object('id', p.id, 'username', p.username, 'display_name', p.display_name, 'avatar_url', p.avatar_url) FROM profiles p WHERE p.id = i.user_id),
    'titles', (SELECT jsonb_build_object('id', ti.id, 'tmdb_id', ti.tmdb_id, 'type', ti.type, 'title', ti.title, 'poster_path', ti.poster_path) FROM titles ti WHERE ti.id = i.title_id)
  )
  FROM items i
  ORDER BY i.created_at DESC
  LIMIT p_limit;
$$;
