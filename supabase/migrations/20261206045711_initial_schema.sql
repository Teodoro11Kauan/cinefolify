-- Cinefolify — Initial Schema
-- Version: 1.0.0
-- Date: 2026-12-06

-- ============================================================================
-- EXTENSIONS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";       -- para busca trigram em titles
CREATE EXTENSION IF NOT EXISTS "vector";       -- para embeddings futuros (IA)

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE title_type AS ENUM ('movie', 'tv');
CREATE TYPE user_title_status AS ENUM ('watched', 'watching', 'interested');
CREATE TYPE review_visibility AS ENUM ('public', 'followers', 'private');
CREATE TYPE theory_type AS ENUM ('canvas', 'markdown');
CREATE TYPE notification_type AS ENUM ('like', 'comment', 'follow', 'mention', 'reply');

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Weighted average calculation for rating criteria
CREATE OR REPLACE FUNCTION calculate_weighted_average(criteria JSONB)
RETURNS NUMERIC(3,1) AS $$
DECLARE
  total_weight NUMERIC := 0;
  weighted_sum NUMERIC := 0;
  c JSONB;
BEGIN
  IF criteria IS NULL OR jsonb_typeof(criteria) <> 'array' THEN
    RETURN NULL;
  END IF;
  FOR c IN SELECT * FROM jsonb_array_elements(criteria)
  LOOP
    total_weight := total_weight + COALESCE((c->>'weight')::NUMERIC, 1.0);
    weighted_sum := weighted_sum + ((c->>'value')::NUMERIC * COALESCE((c->>'weight')::NUMERIC, 1.0));
  END LOOP;
  IF total_weight > 0 THEN
    RETURN ROUND(weighted_sum / total_weight, 1);
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Get follow counts for a user
CREATE OR REPLACE FUNCTION get_follow_counts(user_uuid UUID)
RETURNS TABLE(followers_count BIGINT, following_count BIGINT) AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*) FROM follows WHERE following_id = user_uuid)::BIGINT,
    (SELECT COUNT(*) FROM follows WHERE follower_id = user_uuid)::BIGINT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- TABLES
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PROFILES (extends auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL CHECK (char_length(username) BETWEEN 3 AND 30),
  display_name TEXT,
  bio TEXT CHECK (char_length(bio) <= 500),
  avatar_url TEXT,
  cover_url TEXT,
  website TEXT,
  location TEXT,
  birth_date DATE,
  is_private BOOLEAN DEFAULT FALSE,
  show_stats BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_profiles_username ON profiles(username);
CREATE INDEX idx_profiles_display_name ON profiles(display_name);
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ----------------------------------------------------------------------------
-- TITLES (TMDB cache)
-- ----------------------------------------------------------------------------
CREATE TABLE titles (
  id BIGINT PRIMARY KEY, -- tmdb_id
  type title_type NOT NULL,
  title TEXT NOT NULL,
  original_title TEXT,
  overview TEXT,
  poster_path TEXT,
  backdrop_path TEXT,
  genres JSONB DEFAULT '[]', -- [{id, name}]
  release_date DATE,
  first_air_date DATE,
  last_air_date DATE,
  vote_average NUMERIC(3,1),
  vote_count INTEGER,
  popularity NUMERIC(6,2),
  status TEXT,
  number_of_seasons INTEGER,
  number_of_episodes INTEGER,
  episode_run_time INTEGER[],
  networks JSONB DEFAULT '[]',
  production_countries JSONB DEFAULT '[]',
  spoken_languages JSONB DEFAULT '[]',
  origin_country TEXT[],
  external_ids JSONB DEFAULT '{}', -- imdb_id, facebook_id, etc.
  seasons JSONB DEFAULT '[]', -- se TV: [{season_number, episode_count, air_date, overview, poster_path}]
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_titles_type ON titles(type);
CREATE INDEX idx_titles_title_trgm ON titles USING GIN (title gin_trgm_ops);
CREATE INDEX idx_titles_release_date ON titles(release_date);
CREATE INDEX idx_titles_vote_avg ON titles(vote_average DESC);
CREATE INDEX idx_titles_popularity ON titles(popularity DESC);
CREATE TRIGGER update_titles_updated_at BEFORE UPDATE ON titles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ----------------------------------------------------------------------------
-- USER_TITLES (user's lists + progress + ratings)
-- ----------------------------------------------------------------------------
CREATE TABLE user_titles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title_id BIGINT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
  status user_title_status NOT NULL DEFAULT 'interested',
  progress JSONB DEFAULT '{}', -- {season: 1, episode: 5, watched_episodes: [1,2,3,4,5], last_watched_at: "2024-01-15"}
  rating_overall NUMERIC(3,1), -- 0-10, 1 decimal
  rating_criteria JSONB DEFAULT '[]', -- [{"name": "Roteiro", "value": 8.5, "weight": 1.0}]
  started_at DATE,
  finished_at DATE,
  is_private BOOLEAN DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, title_id)
);

CREATE INDEX idx_user_titles_user_status ON user_titles(user_id, status);
CREATE INDEX idx_user_titles_user_title ON user_titles(user_id, title_id);
CREATE INDEX idx_user_titles_rating ON user_titles(rating_overall DESC) WHERE rating_overall IS NOT NULL;
CREATE TRIGGER update_user_titles_updated_at BEFORE UPDATE ON user_titles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ----------------------------------------------------------------------------
-- REVIEWS
-- ----------------------------------------------------------------------------
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title_id BIGINT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
  season_number INTEGER, -- NULL = review da série inteira
  episode_number INTEGER, -- NULL = review da season/series inteira
  content TEXT NOT NULL, -- Markdown
  content_html TEXT, -- rendered HTML (gerado por Edge Function)
  rating_overall NUMERIC(3,1) NOT NULL,
  rating_criteria JSONB DEFAULT '[]', -- [{"name": "Roteiro", "value": 8.5, "weight": 1.0}]
  spoilers BOOLEAN DEFAULT FALSE,
  visibility review_visibility DEFAULT 'public',
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_reviews_user ON reviews(user_id, created_at DESC);
CREATE INDEX idx_reviews_title ON reviews(title_id, created_at DESC);
CREATE INDEX idx_reviews_title_season_ep ON reviews(title_id, season_number, episode_number);
CREATE INDEX idx_reviews_visibility ON reviews(visibility) WHERE visibility = 'public';
CREATE INDEX idx_reviews_spoilers ON reviews(spoilers) WHERE spoilers = TRUE;
CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ----------------------------------------------------------------------------
-- THEORIES (Canvas + Markdown)
-- ----------------------------------------------------------------------------
CREATE TABLE theories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title_id BIGINT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
  type theory_type NOT NULL DEFAULT 'markdown',
  name TEXT NOT NULL,
  canvas_json JSONB, -- Tldraw store snapshot
  markdown_content TEXT,
  is_private BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_theories_user_title ON theories(user_id, title_id, created_at DESC);
CREATE INDEX idx_theories_title ON theories(title_id, created_at DESC);
CREATE TRIGGER update_theories_updated_at BEFORE UPDATE ON theories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ----------------------------------------------------------------------------
-- FOLLOWS (Social graph)
-- ----------------------------------------------------------------------------
CREATE TABLE follows (
  follower_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id)
);

CREATE INDEX idx_follows_follower ON follows(follower_id);
CREATE INDEX idx_follows_following ON follows(following_id);

-- ----------------------------------------------------------------------------
-- COMMENTS (Reviews, Theories)
-- ----------------------------------------------------------------------------
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  review_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
  theory_id UUID REFERENCES theories(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  content_html TEXT,
  likes_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT one_parent CHECK (
    (review_id IS NOT NULL)::int +
    (theory_id IS NOT NULL)::int = 1
  )
);

CREATE INDEX idx_comments_review ON comments(review_id, created_at);
CREATE INDEX idx_comments_theory ON comments(theory_id, created_at);
CREATE INDEX idx_comments_parent ON comments(parent_id);
CREATE INDEX idx_comments_user ON comments(user_id, created_at DESC);
CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ----------------------------------------------------------------------------
-- LIKES (Reviews, Theories, Comments)
-- ----------------------------------------------------------------------------
CREATE TABLE likes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  review_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
  theory_id UUID REFERENCES theories(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT one_target CHECK (
    (review_id IS NOT NULL)::int +
    (theory_id IS NOT NULL)::int +
    (comment_id IS NOT NULL)::int = 1
  )
);

CREATE INDEX idx_likes_user ON likes(user_id);
CREATE INDEX idx_likes_review ON likes(review_id);
CREATE INDEX idx_likes_theory ON likes(theory_id);
CREATE INDEX idx_likes_comment ON likes(comment_id);

-- ----------------------------------------------------------------------------
-- NOTIFICATIONS
-- ----------------------------------------------------------------------------
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, -- destinatário
  actor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, -- quem fez a ação
  type notification_type NOT NULL,
  review_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
  theory_id UUID REFERENCES theories(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  follow_id UUID, -- follower_id from follows (composite PK, no direct FK)
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_unread ON notifications(user_id, read_at) WHERE read_at IS NULL;
CREATE INDEX idx_notifications_user_created ON notifications(user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- RATING_CRITERIA (Global + User custom)
-- ----------------------------------------------------------------------------
CREATE TABLE rating_criteria (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL = global
  name TEXT NOT NULL CHECK (char_length(name) <= 50),
  description TEXT,
  icon TEXT, -- lucide icon name
  color TEXT, -- hex
  weight NUMERIC(3,2) DEFAULT 1.0,
  is_default BOOLEAN DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_rating_criteria_user ON rating_criteria(user_id, sort_order);
CREATE INDEX idx_rating_criteria_global ON rating_criteria(user_id) WHERE user_id IS NULL;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Titles (public cache)
ALTER TABLE titles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Titles are viewable by everyone" ON titles FOR SELECT USING (true);
CREATE POLICY "Service role can manage titles" ON titles FOR ALL USING (auth.role() = 'service_role');

-- User Titles
ALTER TABLE user_titles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own titles" ON user_titles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own titles" ON user_titles FOR ALL USING (auth.uid() = user_id);

-- Reviews
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reviews viewable by visibility" ON reviews FOR SELECT USING (
  visibility = 'public'
  OR auth.uid() = user_id
  OR (visibility = 'followers' AND EXISTS (
    SELECT 1 FROM follows WHERE follower_id = auth.uid() AND following_id = user_id
  ))
);
CREATE POLICY "Users can manage own reviews" ON reviews FOR ALL USING (auth.uid() = user_id);

-- Theories
ALTER TABLE theories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Theories viewable by visibility" ON theories FOR SELECT USING (
  is_private = FALSE
  OR auth.uid() = user_id
  OR (EXISTS (SELECT 1 FROM follows WHERE follower_id = auth.uid() AND following_id = user_id))
);
CREATE POLICY "Users can manage own theories" ON theories FOR ALL USING (auth.uid() = user_id);

-- Follows
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Follows viewable by everyone" ON follows FOR SELECT USING (true);
CREATE POLICY "Users can manage own follows" ON follows FOR ALL USING (auth.uid() = follower_id);

-- Likes
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Likes viewable by everyone" ON likes FOR SELECT USING (true);
CREATE POLICY "Users manage own likes" ON likes FOR ALL USING (auth.uid() = user_id);

-- Comments
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Comments viewable by everyone" ON comments FOR SELECT USING (true);
CREATE POLICY "Users manage own comments" ON comments FOR ALL USING (auth.uid() = user_id);

-- Notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System creates notifications" ON notifications FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- Rating Criteria
ALTER TABLE rating_criteria ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Criteria viewable" ON rating_criteria FOR SELECT USING (user_id IS NULL OR auth.uid() = user_id);
CREATE POLICY "Users manage own criteria" ON rating_criteria FOR ALL USING (auth.uid() = user_id);

-- ============================================================================
-- DEFAULT GLOBAL RATING CRITERIA (SEED)
-- ============================================================================

INSERT INTO rating_criteria (user_id, name, description, icon, color, weight, is_default, sort_order) VALUES
  (NULL, 'Roteiro', 'Qualidade do roteiro, diálogo e estrutura narrativa', 'file-text', '#C47A4A', 1.0, TRUE, 1),
  (NULL, 'Atuação', 'Performance do elenco', 'users', '#6B8E5C', 1.0, TRUE, 2),
  (NULL, 'Direção', 'Visão do diretor, ritmo e escolhas criativas', 'clapperboard', '#D4A54A', 1.0, TRUE, 3),
  (NULL, 'Fotografia', 'Cinematografia, iluminação, composição visual', 'camera', '#8AB86C', 1.0, TRUE, 4),
  (NULL, 'Trilha Sonora', 'Música original e seleção musical', 'music', '#C05A4A', 1.0, TRUE, 5),
  (NULL, 'Edição', 'Montagem, ritmo, continuidade', 'scissors', '#B06A3D', 1.0, TRUE, 6),
  (NULL, 'Direção de Arte', 'Design de produção, figurino, maquiagem', 'palette', '#9A938A', 1.0, TRUE, 7),
  (NULL, 'Efeitos Visuais', 'VFX, CGI, efeitos práticos', 'sparkles', '#D49A6A', 1.0, TRUE, 8);

-- ============================================================================
-- TRIGGERS FOR AGGREGATES
-- ============================================================================

-- Update review counts on like
CREATE OR REPLACE FUNCTION update_review_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE reviews SET likes_count = likes_count + 1 WHERE id = NEW.review_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE reviews SET likes_count = likes_count - 1 WHERE id = OLD.review_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_review_likes_insert
  AFTER INSERT ON likes
  FOR EACH ROW WHEN (NEW.review_id IS NOT NULL)
  EXECUTE FUNCTION update_review_likes_count();

CREATE TRIGGER trigger_update_review_likes_delete
  AFTER DELETE ON likes
  FOR EACH ROW WHEN (OLD.review_id IS NOT NULL)
  EXECUTE FUNCTION update_review_likes_count();

-- Update theory likes count
CREATE OR REPLACE FUNCTION update_theory_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE theories SET likes_count = likes_count + 1 WHERE id = NEW.theory_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE theories SET likes_count = likes_count - 1 WHERE id = OLD.theory_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_theory_likes_insert
  AFTER INSERT ON likes
  FOR EACH ROW WHEN (NEW.theory_id IS NOT NULL)
  EXECUTE FUNCTION update_theory_likes_count();

CREATE TRIGGER trigger_update_theory_likes_delete
  AFTER DELETE ON likes
  FOR EACH ROW WHEN (OLD.theory_id IS NOT NULL)
  EXECUTE FUNCTION update_theory_likes_count();

-- Update comment counts on review/theory
CREATE OR REPLACE FUNCTION update_comment_counts()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.review_id IS NOT NULL THEN
      UPDATE reviews SET comments_count = comments_count + 1 WHERE id = NEW.review_id;
    ELSIF NEW.theory_id IS NOT NULL THEN
      UPDATE theories SET comments_count = comments_count + 1 WHERE id = NEW.theory_id;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.review_id IS NOT NULL THEN
      UPDATE reviews SET comments_count = comments_count - 1 WHERE id = OLD.review_id;
    ELSIF OLD.theory_id IS NOT NULL THEN
      UPDATE theories SET comments_count = comments_count - 1 WHERE id = OLD.theory_id;
    END IF;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_comment_counts
  AFTER INSERT OR DELETE ON comments
  FOR EACH ROW
  EXECUTE FUNCTION update_comment_counts();