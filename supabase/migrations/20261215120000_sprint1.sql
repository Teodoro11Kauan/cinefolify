-- ============================================================================
-- Sprint 1 — teorias com visibilidade, contadores confiáveis, likes únicos,
-- comentários seguindo a visibilidade do pai, avatares, onboarding e feed
-- paginado.
--
-- Corrige três bugs encontrados na revisão de 2026-12-15:
--   a) o trigger de likes de teoria atualizava theories.likes_count, coluna que
--      não existia: curtir/comentar uma teoria dava erro;
--   b) os triggers de contagem rodavam com o RLS de quem curtia, e o RLS só deixa
--      o DONO atualizar a review: curtir a review de outra pessoa não contava;
--   c) teorias "Só eu" (is_private) apareciam para seguidores;
--   d) upsert_title falhava com popularidade > 9999.99 quando quem chamava não
--      limitava antes (o jsonb_populate_record convertia para NUMERIC(6,2)
--      antes do LEAST; o app limitava no cliente e por isso não quebrava).
-- ============================================================================


-- ============================================================================
-- 0. TITLES: popularidade sem teto + duração de filme (estatísticas de tempo)
-- ============================================================================

ALTER TABLE titles ALTER COLUMN popularity TYPE NUMERIC(12,3);
ALTER TABLE titles ADD COLUMN IF NOT EXISTS runtime INTEGER;
COMMENT ON COLUMN titles.runtime IS 'duração do filme em minutos (séries usam episode_run_time)';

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
    status, number_of_seasons, number_of_episodes, episode_run_time, runtime, networks,
    production_countries, spoken_languages, origin_country, external_ids, seasons
  )
  SELECT
    r.tmdb_id, r.type, r.title, r.original_title, r.overview, r.poster_path, r.backdrop_path, coalesce(r.genres, '[]'),
    r.release_date, r.first_air_date, r.last_air_date, r.vote_average, r.vote_count, r.popularity,
    r.status, r.number_of_seasons, r.number_of_episodes, r.episode_run_time, r.runtime, coalesce(r.networks, '[]'),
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
    runtime = EXCLUDED.runtime,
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


-- ============================================================================
-- 1. THEORIES: visibilidade igual à das reviews + contadores
-- ============================================================================

ALTER TABLE theories ADD COLUMN IF NOT EXISTS visibility review_visibility NOT NULL DEFAULT 'public';
UPDATE theories
   SET visibility = CASE WHEN is_private THEN 'private'::review_visibility ELSE 'public'::review_visibility END;

ALTER TABLE theories ADD COLUMN IF NOT EXISTS likes_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE theories ADD COLUMN IF NOT EXISTS comments_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE theories ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ;

-- A policy antiga depende de is_private: sai antes da coluna
DROP POLICY IF EXISTS "Theories viewable by visibility" ON theories;
CREATE POLICY "Theories viewable by visibility" ON theories FOR SELECT USING (
  visibility = 'public'
  OR auth.uid() = user_id
  OR (visibility = 'followers' AND EXISTS (
    SELECT 1 FROM follows WHERE follower_id = auth.uid() AND following_id = theories.user_id
  ))
);

ALTER TABLE theories DROP COLUMN IF EXISTS is_private;

CREATE INDEX IF NOT EXISTS idx_theories_public ON theories(created_at DESC) WHERE visibility = 'public';


-- ============================================================================
-- 2. REVIEWS: marca de edição + nota válida
-- ----------------------------------------------------------------------------
-- updated_at muda até quando alguém curte (o contador fica na própria linha),
-- então "editada" usa uma coluna própria, gravada pelo app ao salvar.
-- ============================================================================

ALTER TABLE reviews ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ;

ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_rating_range;
ALTER TABLE reviews ADD CONSTRAINT reviews_rating_range
  CHECK (rating_overall >= 0 AND rating_overall <= 10) NOT VALID;

ALTER TABLE user_titles DROP CONSTRAINT IF EXISTS user_titles_rating_range;
ALTER TABLE user_titles ADD CONSTRAINT user_titles_rating_range
  CHECK (rating_overall IS NULL OR (rating_overall >= 0 AND rating_overall <= 10)) NOT VALID;

CREATE INDEX IF NOT EXISTS idx_reviews_public_created ON reviews(created_at DESC) WHERE visibility = 'public';


-- ============================================================================
-- 3. LIKES: um por pessoa e alvo
-- ============================================================================

-- Duplicatas antigas (o trigger de DELETE desconta do contador, que fica certo)
DELETE FROM likes a
 USING likes b
 WHERE a.ctid > b.ctid
   AND a.user_id = b.user_id
   AND a.review_id IS NOT DISTINCT FROM b.review_id
   AND a.theory_id IS NOT DISTINCT FROM b.theory_id
   AND a.comment_id IS NOT DISTINCT FROM b.comment_id;

CREATE UNIQUE INDEX IF NOT EXISTS likes_user_review_key  ON likes(user_id, review_id)  WHERE review_id  IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS likes_user_theory_key  ON likes(user_id, theory_id)  WHERE theory_id  IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS likes_user_comment_key ON likes(user_id, comment_id) WHERE comment_id IS NOT NULL;


-- ============================================================================
-- 4. CONTADORES: SECURITY DEFINER para valer em linhas de outras pessoas
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_review_likes_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE reviews SET likes_count = coalesce(likes_count, 0) + 1 WHERE id = NEW.review_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE reviews SET likes_count = greatest(coalesce(likes_count, 0) - 1, 0) WHERE id = OLD.review_id;
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_theory_likes_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE theories SET likes_count = likes_count + 1 WHERE id = NEW.theory_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE theories SET likes_count = greatest(likes_count - 1, 0) WHERE id = OLD.theory_id;
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_comment_likes_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE comments SET likes_count = coalesce(likes_count, 0) + 1 WHERE id = NEW.comment_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE comments SET likes_count = greatest(coalesce(likes_count, 0) - 1, 0) WHERE id = OLD.comment_id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trigger_update_comment_likes_insert ON likes;
CREATE TRIGGER trigger_update_comment_likes_insert
  AFTER INSERT ON likes
  FOR EACH ROW WHEN (NEW.comment_id IS NOT NULL)
  EXECUTE FUNCTION public.update_comment_likes_count();

DROP TRIGGER IF EXISTS trigger_update_comment_likes_delete ON likes;
CREATE TRIGGER trigger_update_comment_likes_delete
  AFTER DELETE ON likes
  FOR EACH ROW WHEN (OLD.comment_id IS NOT NULL)
  EXECUTE FUNCTION public.update_comment_likes_count();

CREATE OR REPLACE FUNCTION public.update_comment_counts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.review_id IS NOT NULL THEN
      UPDATE reviews SET comments_count = coalesce(comments_count, 0) + 1 WHERE id = NEW.review_id;
    ELSIF NEW.theory_id IS NOT NULL THEN
      UPDATE theories SET comments_count = comments_count + 1 WHERE id = NEW.theory_id;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.review_id IS NOT NULL THEN
      UPDATE reviews SET comments_count = greatest(coalesce(comments_count, 0) - 1, 0) WHERE id = OLD.review_id;
    ELSIF OLD.theory_id IS NOT NULL THEN
      UPDATE theories SET comments_count = greatest(comments_count - 1, 0) WHERE id = OLD.theory_id;
    END IF;
  END IF;
  RETURN NULL;
END;
$$;

-- Recontagem: os valores antigos podem estar errados pelo bug (b)
UPDATE reviews r SET
  likes_count    = (SELECT count(*) FROM likes l    WHERE l.review_id = r.id),
  comments_count = (SELECT count(*) FROM comments c WHERE c.review_id = r.id);
UPDATE theories t SET
  likes_count    = (SELECT count(*) FROM likes l    WHERE l.theory_id = t.id),
  comments_count = (SELECT count(*) FROM comments c WHERE c.theory_id = t.id);
UPDATE comments c SET
  likes_count    = (SELECT count(*) FROM likes l    WHERE l.comment_id = c.id);


-- ============================================================================
-- 5. COMMENTS: seguem a visibilidade da review/teoria
-- ----------------------------------------------------------------------------
-- Antes qualquer pessoa lia (e podia criar) comentários de uma review privada.
-- O EXISTS abaixo passa pelo RLS de reviews/theories.
-- O dono da review/teoria pode apagar comentários nela (moderação).
-- ============================================================================

ALTER TABLE comments DROP CONSTRAINT IF EXISTS comments_content_length;
ALTER TABLE comments ADD CONSTRAINT comments_content_length
  CHECK (char_length(content) BETWEEN 1 AND 2000) NOT VALID;

DROP POLICY IF EXISTS "Comments viewable by everyone" ON comments;
DROP POLICY IF EXISTS "Users manage own comments" ON comments;
DROP POLICY IF EXISTS "Comments follow parent visibility" ON comments;
DROP POLICY IF EXISTS "Users comment on visible content" ON comments;
DROP POLICY IF EXISTS "Users edit own comments" ON comments;
DROP POLICY IF EXISTS "Authors and owners delete comments" ON comments;

CREATE POLICY "Comments follow parent visibility" ON comments FOR SELECT USING (
  auth.uid() = user_id
  OR (review_id IS NOT NULL AND EXISTS (SELECT 1 FROM reviews r WHERE r.id = comments.review_id))
  OR (theory_id IS NOT NULL AND EXISTS (SELECT 1 FROM theories t WHERE t.id = comments.theory_id))
);

CREATE POLICY "Users comment on visible content" ON comments FOR INSERT WITH CHECK (
  auth.uid() = user_id
  AND (
    (review_id IS NOT NULL AND EXISTS (SELECT 1 FROM reviews r WHERE r.id = comments.review_id))
    OR (theory_id IS NOT NULL AND EXISTS (SELECT 1 FROM theories t WHERE t.id = comments.theory_id))
  )
);

CREATE POLICY "Users edit own comments" ON comments FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authors and owners delete comments" ON comments FOR DELETE USING (
  auth.uid() = user_id
  OR EXISTS (SELECT 1 FROM reviews r WHERE r.id = comments.review_id AND r.user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM theories t WHERE t.id = comments.theory_id AND t.user_id = auth.uid())
);


-- ============================================================================
-- 6. PROFILES: onboarding, gêneros favoritos, username normalizado
-- ============================================================================

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS favorite_genres INTEGER[] NOT NULL DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS onboarded_at TIMESTAMPTZ;

-- Usernames são minúsculos (o trigger de cadastro já normaliza); "Kauan" e "kauan" não convivem
CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower_key ON profiles (lower(username));
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_username_format;
ALTER TABLE profiles ADD CONSTRAINT profiles_username_format
  CHECK (username ~ '^[a-z0-9_]{3,30}$') NOT VALID;

-- Cadastro: aproveita nome e foto do Google quando o login é OAuth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta JSONB := coalesce(NEW.raw_user_meta_data, '{}'::jsonb);
  base_username TEXT;
  final_username TEXT;
BEGIN
  base_username := lower(regexp_replace(
    coalesce(meta->>'username', split_part(NEW.email, '@', 1), 'user'),
    '[^a-zA-Z0-9_]', '', 'g'
  ));
  IF char_length(base_username) < 3 THEN
    base_username := base_username || 'user';
  END IF;
  base_username := left(base_username, 24);
  final_username := base_username;

  WHILE EXISTS (SELECT 1 FROM profiles WHERE lower(username) = final_username) LOOP
    final_username := base_username || '_' || substr(md5(random()::text), 1, 5);
  END LOOP;

  INSERT INTO profiles (id, username, display_name, avatar_url)
  VALUES (
    NEW.id,
    final_username,
    coalesce(meta->>'display_name', meta->>'full_name', meta->>'name', meta->>'username', final_username),
    coalesce(meta->>'avatar_url', meta->>'picture')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;


-- ============================================================================
-- 7. STORAGE: bucket público de avatares, cada um grava na própria pasta
-- ----------------------------------------------------------------------------
-- Caminho: avatars/<user_id>/<arquivo>
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('avatars', 'avatars', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Avatar images are public" ON storage.objects;
DROP POLICY IF EXISTS "Users upload own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users update own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users delete own avatar" ON storage.objects;

CREATE POLICY "Avatar images are public" ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Users upload own avatar" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users update own avatar" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users delete own avatar" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);


-- ============================================================================
-- 8. FEED: paginação por cursor, escopo "seguindo" ou "comunidade"
-- ----------------------------------------------------------------------------
-- p_scope = 'following' → quem o usuário segue + ele mesmo (RLS decide o resto)
-- p_scope = 'everyone'  → tudo que é público, de qualquer pessoa
-- p_before = created_at do último item da página anterior (NULL = começo)
-- canvas_json saiu do payload: é pesado e o feed não desenha o canvas.
-- ============================================================================

DROP FUNCTION IF EXISTS public.get_feed(UUID, INT);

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
      NULL, NULL,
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
