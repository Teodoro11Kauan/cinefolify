-- ============================================================================
-- 1. Criação automática de profile no cadastro
-- ----------------------------------------------------------------------------
-- O app inseria o profile pelo client logo após o signUp. Com confirmação de
-- email ligada não há sessão nesse momento e o RLS bloqueia o insert.
-- O username vem de raw_user_meta_data (enviado no signUp); sem ele, deriva do
-- email. Um sufixo aleatório resolve colisão.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base_username TEXT;
  final_username TEXT;
BEGIN
  base_username := lower(regexp_replace(
    coalesce(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1), 'user'),
    '[^a-zA-Z0-9_]', '', 'g'
  ));
  IF char_length(base_username) < 3 THEN
    base_username := base_username || 'user';
  END IF;
  base_username := left(base_username, 24);
  final_username := base_username;

  WHILE EXISTS (SELECT 1 FROM profiles WHERE username = final_username) LOOP
    final_username := base_username || '_' || substr(md5(random()::text), 1, 5);
  END LOOP;

  INSERT INTO profiles (id, username, display_name)
  VALUES (
    NEW.id,
    final_username,
    coalesce(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'username', final_username)
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Backfill: usuários que já se cadastraram sem profile
INSERT INTO profiles (id, username, display_name)
SELECT
  u.id,
  left(lower(regexp_replace(coalesce(split_part(u.email, '@', 1), 'user'), '[^a-zA-Z0-9_]', '', 'g')), 20)
    || '_' || substr(md5(u.id::text), 1, 5),
  split_part(u.email, '@', 1)
FROM auth.users u
LEFT JOIN profiles p ON p.id = u.id
WHERE p.id IS NULL;

-- ============================================================================
-- 2. FKs para profiles
-- ----------------------------------------------------------------------------
-- As colunas user_id apontam para auth.users, que o PostgREST não expõe.
-- Sem FK para profiles, embeds como `user:profiles!user_id(...)` falham.
-- profiles.id = auth.users.id, então as FKs abaixo são equivalentes e mantêm
-- o ON DELETE CASCADE.
-- ============================================================================

ALTER TABLE user_titles   ADD CONSTRAINT user_titles_user_id_profiles_fkey   FOREIGN KEY (user_id)      REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE reviews       ADD CONSTRAINT reviews_user_id_profiles_fkey       FOREIGN KEY (user_id)      REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE theories      ADD CONSTRAINT theories_user_id_profiles_fkey      FOREIGN KEY (user_id)      REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE comments      ADD CONSTRAINT comments_user_id_profiles_fkey      FOREIGN KEY (user_id)      REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE likes         ADD CONSTRAINT likes_user_id_profiles_fkey         FOREIGN KEY (user_id)      REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE follows       ADD CONSTRAINT follows_follower_id_profiles_fkey   FOREIGN KEY (follower_id)  REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE follows       ADD CONSTRAINT follows_following_id_profiles_fkey  FOREIGN KEY (following_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE notifications ADD CONSTRAINT notifications_user_id_profiles_fkey FOREIGN KEY (user_id)      REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE notifications ADD CONSTRAINT notifications_actor_id_profiles_fkey FOREIGN KEY (actor_id)    REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE rating_criteria ADD CONSTRAINT rating_criteria_user_id_profiles_fkey FOREIGN KEY (user_id)  REFERENCES profiles(id) ON DELETE CASCADE;

-- ============================================================================
-- 3. get_feed
-- ----------------------------------------------------------------------------
-- Reviews e teorias de quem o usuário segue + as dele, mais recentes primeiro.
-- SECURITY INVOKER: o RLS de reviews/theories continua valendo.
-- `type` = 'review' | 'theory' (o tipo da teoria vai em `theory_type`).
-- ============================================================================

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
    'titles', (SELECT jsonb_build_object('id', ti.id, 'type', ti.type, 'title', ti.title, 'poster_path', ti.poster_path) FROM titles ti WHERE ti.id = i.title_id)
  )
  FROM items i
  ORDER BY i.created_at DESC
  LIMIT p_limit;
$$;

GRANT EXECUTE ON FUNCTION public.get_feed(UUID, INT) TO authenticated;

-- ============================================================================
-- 4. upsert_title: cache TMDB pelo client
-- ----------------------------------------------------------------------------
-- `titles` só aceita escrita do service_role, mas nada populava o cache:
-- abrir um título vindo da busca dava "não encontrado" e user_titles/reviews
-- falhavam na FK. Usuários autenticados gravam o que vem do TMDB por aqui.
--
-- ATENÇÃO: titles.id é o id do TMDB, que se repete entre filme e série.
-- Se já existe um registro com o mesmo id e outro tipo, NÃO sobrescreve
-- (retorna NULL). Corrigir de vez exige chave (type, id): ver DECISIONS.md.
--
-- Futuro: mover para a Edge Function tmdb-sync, que busca no TMDB do lado do
-- servidor (hoje o client é quem manda os dados).
-- ============================================================================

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
    id, type, title, original_title, overview, poster_path, backdrop_path, genres,
    release_date, first_air_date, last_air_date, vote_average, vote_count, popularity,
    status, number_of_seasons, number_of_episodes, episode_run_time, networks,
    production_countries, spoken_languages, origin_country, external_ids, seasons
  )
  SELECT
    r.id, r.type, r.title, r.original_title, r.overview, r.poster_path, r.backdrop_path, coalesce(r.genres, '[]'),
    -- popularity é NUMERIC(6,2) e o TMDB passa de 9999 em títulos em alta
    r.release_date, r.first_air_date, r.last_air_date, r.vote_average, r.vote_count, LEAST(r.popularity, 9999.99),
    r.status, r.number_of_seasons, r.number_of_episodes, r.episode_run_time, coalesce(r.networks, '[]'),
    coalesce(r.production_countries, '[]'), coalesce(r.spoken_languages, '[]'), r.origin_country,
    coalesce(r.external_ids, '{}'), coalesce(r.seasons, '[]')
  FROM jsonb_populate_record(NULL::titles, p_title) r
  ON CONFLICT (id) DO UPDATE SET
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
  WHERE t.type = EXCLUDED.type
  RETURNING * INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_title(JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.upsert_title(JSONB) TO authenticated;
