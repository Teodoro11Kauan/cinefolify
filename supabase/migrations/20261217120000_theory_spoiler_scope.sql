-- ============================================================================
-- Proteção de spoiler: até qual episódio a teoria vai
-- ----------------------------------------------------------------------------
-- NULL em season_number = pode falar da série inteira (ou é filme). As teorias
-- que já existem ficam assim: o app só mostra para quem terminou o título.
-- O app compara com user_titles.progress; nada aqui depende do RLS.
-- Aplicar ANTES de publicar o app novo: as listas de teorias leem estas colunas.
-- ============================================================================

ALTER TABLE theories ADD COLUMN IF NOT EXISTS season_number INTEGER;
ALTER TABLE theories ADD COLUMN IF NOT EXISTS episode_number INTEGER;

ALTER TABLE theories DROP CONSTRAINT IF EXISTS theories_episode_scope;
ALTER TABLE theories ADD CONSTRAINT theories_episode_scope CHECK (
  (season_number IS NULL OR season_number > 0)
  AND (episode_number IS NULL OR (season_number IS NOT NULL AND episode_number > 0))
);

COMMENT ON COLUMN theories.season_number IS 'até qual temporada a teoria vai (NULL = título inteiro)';
COMMENT ON COLUMN theories.episode_number IS 'até qual episódio da temporada (NULL = temporada inteira)';

-- Feed: teorias passam a trazer temporada e episódio (o resto é igual)
CREATE OR REPLACE FUNCTION public.get_feed(
  p_user_id UUID,
  p_limit INT DEFAULT 30,
  p_before TIMESTAMPTZ DEFAULT NULL,
  p_scope TEXT DEFAULT 'following'
)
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
      r.content, NULL::text AS markdown_content, NULL::text AS theory_type, NULL::text AS name,
      r.rating_overall, r.rating_criteria, r.spoilers, r.visibility::text AS visibility,
      r.season_number, r.episode_number,
      coalesce(r.likes_count, 0) AS likes_count, coalesce(r.comments_count, 0) AS comments_count,
      EXISTS (SELECT 1 FROM likes l WHERE l.review_id = r.id AND l.user_id = p_user_id) AS user_like
    FROM reviews r
    WHERE (p_before IS NULL OR r.created_at < p_before)
      AND CASE WHEN p_scope = 'everyone'
               THEN r.visibility = 'public'
               ELSE r.user_id IN (SELECT id FROM authors) END
    UNION ALL
    SELECT
      t.id, 'theory', t.created_at, t.user_id, t.title_id,
      NULL, t.markdown_content, t.type::text, t.name,
      NULL, NULL, NULL, t.visibility::text,
      t.season_number, t.episode_number,
      t.likes_count, t.comments_count,
      EXISTS (SELECT 1 FROM likes l WHERE l.theory_id = t.id AND l.user_id = p_user_id)
    FROM theories t
    WHERE (p_before IS NULL OR t.created_at < p_before)
      AND CASE WHEN p_scope = 'everyone'
               THEN t.visibility = 'public'
               ELSE t.user_id IN (SELECT id FROM authors) END
  )
  SELECT to_jsonb(i) || jsonb_build_object(
    'user',   (SELECT jsonb_build_object('id', p.id, 'username', p.username, 'display_name', p.display_name, 'avatar_url', p.avatar_url)
                 FROM profiles p WHERE p.id = i.user_id),
    'titles', (SELECT jsonb_build_object('id', ti.id, 'tmdb_id', ti.tmdb_id, 'type', ti.type, 'title', ti.title, 'poster_path', ti.poster_path, 'backdrop_path', ti.backdrop_path)
                 FROM titles ti WHERE ti.id = i.title_id)
  )
  FROM items i
  ORDER BY i.created_at DESC
  LIMIT greatest(1, least(p_limit, 100));
$$;

GRANT EXECUTE ON FUNCTION public.get_feed(UUID, INT, TIMESTAMPTZ, TEXT) TO authenticated;
