---
tipo: documento
atualizado: 2026-12-06
tags: [cinefolify, arquitetura, schema, fluxos]
---

# Cinefolify — Arquitetura Técnica

## Visão Geral

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT APPS                              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  iOS App    │  │ Android App │  │  Web App    │  (Expo       │
│  │  (Expo)     │  │  (Expo)     │  │  (Expo Web) │   Router)    │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘              │
│         │                │                │                      │
│         └────────────────┼────────────────┘                      │
│                          ▼                                       │
│              ┌───────────────────────┐                           │
│              │   Shared React Code   │                           │
│              │  (packages/ui, core)  │                           │
│              └───────────┬───────────┘                           │
└──────────────────────────┼──────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                      DESKTOP APP                                │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Tauri v2  ──►  WebView (WebView2 / WebKit)             │   │
│  │  Rust backend: window mgmt, file system, auto-update   │   │
│  └─────────────────────────────────────────────────────────┘   │
└──────────────────────────┼──────────────────────────────────────┘
                           │
           ┌───────────────┼───────────────┐
           ▼               ▼               ▼
    ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
    │  Supabase   │ │    TMDB     │ │  Edge Funcs │
    │  (Postgres) │ │   (REST)    │ │  (Deno)     │
    └─────────────┘ └─────────────┘ └─────────────┘
```

---

## Schema do Banco (Supabase/PostgreSQL)

### Extensions Necessárias
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector"; -- para embeddings futuros (IA)
```

### Enums
```sql
CREATE TYPE title_type AS ENUM ('movie', 'tv');
CREATE TYPE user_title_status AS ENUM ('watched', 'watching', 'interested');
CREATE TYPE review_visibility AS ENUM ('public', 'followers', 'private');
CREATE TYPE theory_type AS ENUM ('canvas', 'markdown');
CREATE TYPE notification_type AS ENUM ('like', 'comment', 'follow', 'mention', 'reply');
```

### Tabelas Principais

#### 1. `profiles` (extends auth.users)
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL CHECK (char_length(username) >= 3 AND char_length(username) <= 30),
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
```

#### 2. `titles` (cache TMDB)
```sql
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
  status TEXT, -- "Released", "In Production", etc.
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
CREATE INDEX idx_titles_title_trgm ON titles USING GIN (title gin_trgm_ops); -- precisa pg_trgm
CREATE INDEX idx_titles_release_date ON titles(release_date);
CREATE INDEX idx_titles_vote_avg ON titles(vote_average DESC);
```

#### 3. `user_titles` (lista do usuário)
```sql
CREATE TABLE user_titles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title_id BIGINT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
  status user_title_status NOT NULL DEFAULT 'interested',
  progress JSONB DEFAULT '{}', -- {season: 1, episode: 5, watched_episodes: [1,2,3,4,5], last_watched_at: "2024-01-15"}
  rating_overall NUMERIC(3,1), -- 0-10, 1 decimal
  rating_criteria JSONB DEFAULT '[]', -- [{"name": "Roteiro", "value": 8.5}, {"name": "Atuação", "value": 9.0}]
  started_at DATE,
  finished_at DATE,
  is_private BOOLEAN DEFAULT FALSE,
  notes TEXT, -- notas privadas do usuário
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, title_id)
);

CREATE INDEX idx_user_titles_user_status ON user_titles(user_id, status);
CREATE INDEX idx_user_titles_user_title ON user_titles(user_id, title_id);
```

#### 4. `reviews`
```sql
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
```

#### 5. `theories` (canvas + markdown)
```sql
CREATE TABLE theories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title_id BIGINT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
  type theory_type NOT NULL DEFAULT 'markdown',
  name TEXT NOT NULL, -- título da teoria
  canvas_json JSONB, -- Tldraw store snapshot {page: {id, shapes: [...], bindings: [...]}, viewport: {...}}
  markdown_content TEXT,
  is_private BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_theories_user_title ON theories(user_id, title_id, created_at DESC);
```

#### 6. `follows` (rede social)
```sql
CREATE TABLE follows (
  follower_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id)
);

CREATE INDEX idx_follows_follower ON follows(follower_id);
CREATE INDEX idx_follows_following ON follows(following_id);
```

#### 7. `likes` (reviews, theories, comments)
```sql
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
```

#### 8. `comments` (reviews, theories)
```sql
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  review_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
  theory_id UUID REFERENCES theories(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES comments(id) ON DELETE CASCADE, -- replies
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
```

#### 9. `notifications`
```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, -- destinatário
  actor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, -- quem fez a ação
  type notification_type NOT NULL,
  review_id UUID REFERENCES reviews(id) ON DELETE CASCADE,
  theory_id UUID REFERENCES theories(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  follow_id UUID REFERENCES follows(follower_id) ON DELETE CASCADE, -- para follow
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_unread ON notifications(user_id, read_at) WHERE read_at IS NULL;
CREATE INDEX idx_notifications_user_created ON notifications(user_id, created_at DESC);
```

#### 10. `rating_criteria` (critérios globais + por usuário)
```sql
CREATE TABLE rating_criteria (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL = global
  name TEXT NOT NULL CHECK (char_length(name) <= 50),
  description TEXT,
  icon TEXT, -- lucide icon name
  color TEXT, -- hex
  weight NUMERIC(3,2) DEFAULT 1.0, -- peso na média ponderada
  is_default BOOLEAN DEFAULT FALSE, -- se global, aparece para todos
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_rating_criteria_user ON rating_criteria(user_id, sort_order);
CREATE INDEX idx_rating_criteria_global ON rating_criteria(user_id) WHERE user_id IS NULL;
```

---

## Row Level Security (RLS)

```sql
-- Profiles: público para leitura, próprio para escrita
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Titles: público (cache TMDB)
ALTER TABLE titles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Titles are viewable by everyone" ON titles FOR SELECT USING (true);
CREATE POLICY "Service role can manage titles" ON titles FOR ALL USING (auth.role() = 'service_role');

-- User Titles: próprio usuário
ALTER TABLE user_titles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own titles" ON user_titles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can manage own titles" ON user_titles FOR ALL USING (auth.uid() = user_id);

-- Reviews: visibilidade baseada em policy
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reviews viewable" ON reviews FOR SELECT USING (
  visibility = 'public' 
  OR auth.uid() = user_id
  OR (visibility = 'followers' AND EXISTS (
    SELECT 1 FROM follows WHERE follower_id = auth.uid() AND following_id = user_id
  ))
);
CREATE POLICY "Users can manage own reviews" ON reviews FOR ALL USING (auth.uid() = user_id);

-- Theories: similar a reviews
ALTER TABLE theories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Theories viewable by visibility" ON theories FOR SELECT USING (
  is_private = FALSE 
  OR auth.uid() = user_id
  OR (EXISTS (SELECT 1 FROM follows WHERE follower_id = auth.uid() AND following_id = user_id))
);
CREATE POLICY "Users can manage own theories" ON theories FOR ALL USING (auth.uid() = user_id);

-- Follows: público para leitura (quem segue quem), próprio para escrita
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Follows viewable" ON follows FOR SELECT USING (true);
CREATE POLICY "Users can manage own follows" ON follows FOR ALL USING (auth.uid() = follower_id);

-- Likes, Comments, Notifications: próprio usuário
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Likes viewable" ON likes FOR SELECT USING (true);
CREATE POLICY "Users manage own likes" ON likes FOR ALL USING (auth.uid() = user_id);

ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Comments viewable by parent visibility" ON comments FOR SELECT USING (true); -- simplificado
CREATE POLICY "Users manage own comments" ON comments FOR ALL USING (auth.uid() = user_id);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System creates notifications" ON notifications FOR INSERT WITH CHECK (auth.role() = 'service_role');

-- Rating Criteria: globais + próprios
ALTER TABLE rating_criteria ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Criteria viewable" ON rating_criteria FOR SELECT USING (user_id IS NULL OR auth.uid() = user_id);
CREATE POLICY "Users manage own criteria" ON rating_criteria FOR ALL USING (auth.uid() = user_id);
```

---

## Funções SQL Úteis

```sql
-- Atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger genérico
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-- repetir para todas as tabelas com updated_at

-- Contar seguidores/seguindo
CREATE OR REPLACE FUNCTION get_follow_counts(user_uuid UUID)
RETURNS TABLE(followers_count BIGINT, following_count BIGINT) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    (SELECT COUNT(*) FROM follows WHERE following_id = user_uuid)::BIGINT,
    (SELECT COUNT(*) FROM follows WHERE follower_id = user_uuid)::BIGINT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Média ponderada de rating_criteria
CREATE OR REPLACE FUNCTION calculate_weighted_average(criteria JSONB, global_criteria JSONB)
RETURNS NUMERIC(3,1) AS $$
DECLARE
  total_weight NUMERIC := 0;
  weighted_sum NUMERIC := 0;
  c JSONB;
BEGIN
  FOR c IN SELECT * FROM jsonb_array_elements(criteria)
  LOOP
    -- buscar peso do critério global se existir
    total_weight := total_weight + COALESCE((c->>'weight')::NUMERIC, 1.0);
    weighted_sum := weighted_sum + ((c->>'value')::NUMERIC * COALESCE((c->>'weight')::NUMERIC, 1.0));
  END LOOP;
  IF total_weight > 0 THEN
    RETURN ROUND(weighted_sum / total_weight, 1);
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql IMMUTABLE;
```

---

## Edge Functions (Supabase/Deno)

| Função | Gatilho | Descrição |
|--------|---------|-----------|
| `tmdb-sync` | Cron (diário) + Manual | Sincroniza títulos populares, busca detalhes, atualiza cache |
| `tmdb-search` | HTTP (client) | Proxy de busca TMDB com rate limit + cache |
| `render-markdown` | HTTP / Trigger (review/theory insert) | Converte Markdown → HTML (sanitizado) |
| `notify` | Trigger (like, comment, follow) | Cria notificação + push (se configurado) |
| `aggregate-rating` | Trigger (review insert/update) | Atualiza média do título (materialized view) |
| `export-user-data` | HTTP (user request) | GDPR/LGPD export → JSON + Markdown zip |

---

## Fluxos Principais

### 1. Onboarding + Auth
```
User abre app
  │
  ├─► Não logado → Tela Auth (Login/Register/Google)
  │     │
  │     ├─ Email/Senha → Supabase Auth → Email verification
  │     └─ Google OAuth → Supabase Auth → Callback
  │
  └─► Logado → Carrega Profile → Home/Feed
```

### 2. Busca + Adicionar Título
```
User busca "Breaking Bad"
  │
  ├─► Expo App → Edge Function `tmdb-search` → TMDB API
  │     │
  │     └─► Retorna resultados → Lista com poster, ano, tipo
  │
  └─► User clica em resultado
        │
        ├─► Edge Function `tmdb-sync` (se não em cache) → Detalhes completos + seasons
        │
        └─► Modal "Adicionar à lista" → Status + Progresso + Notas
              │
              └─► INSERT/UPDATE user_titles → Realtime → Atualiza UI
```

### 3. Criar Review (Título ou Episódio)
```
User na tela do título/episódio → Botão "Escrever Review"
  │
  ├─► Modal/Sheet: 
  │     ├─ Nota geral (0-10, 0.5 steps)
  │     ├─ Critérios: globais + custom (arrastar para reordenar)
  │     ├─ Editor Markdown (toolbar, preview)
  │     ├─ Toggle Spoilers
  │     └─ Visibilidade (Público/Seguidores/Privado)
  │
  └─► Submit → INSERT reviews → Trigger `render-markdown` + `notify` + `aggregate-rating`
        │
        └─► Realtime → Feed dos seguidores atualiza
```

### 4. Canvas Teoria (Tldraw)
```
User na tela do título → Aba "Teorias" → Nova Teoria → "Canvas"
  │
  ├─► Carrega Tldraw Editor (iframe ou component)
  │     │
  │     ├─ Tools: Note, Arrow, Shape, Image, Text, Select
  │     ├─ Shortcuts: V=Select, N=Note, A=Arrow, /=Command palette
  │     ├─ Auto-save (debounce 2s) → UPDATE theories SET canvas_json
  │     └─ Export: PNG, SVG, JSON
  │
  └─► Teoria salva → Aparece na lista + Feed (se público)
```

### 5. Feed Social
```
Home/Feed Tab
  │
  ├─► Query: reviews + theories + activity dos seguidos (UNION + ORDER BY created_at)
  │     │
  │     ├─ Filtros: Tipo (Review/Teoria), Seguidos, Populares, Recentes
  │     └─ Paginação: Cursor-based (created_at + id)
  │
  └─► Render: Cards com preview, like, comment, share
```

---

## Tipos TypeScript (packages/core/src/types)

```typescript
// Core types shared across apps
export type TitleType = 'movie' | 'tv';
export type UserTitleStatus = 'watched' | 'watching' | 'interested';
export type ReviewVisibility = 'public' | 'followers' | 'private';
export type TheoryType = 'canvas' | 'markdown';
export type NotificationType = 'like' | 'comment' | 'follow' | 'mention' | 'reply';

export interface Title {
  id: number;
  type: TitleType;
  title: string;
  original_title: string;
  overview: string | null;
  poster_path: string | null;
  backdrop_path: string | null;
  genres: Genre[];
  release_date: string | null;
  first_air_date: string | null;
  vote_average: number;
  vote_count: number;
  seasons: Season[]; // se TV
  updated_at: string;
}

export interface UserTitle {
  id: string;
  user_id: string;
  title_id: number;
  status: UserTitleStatus;
  progress: UserProgress;
  rating_overall: number | null;
  rating_criteria: RatingCriterion[];
  started_at: string | null;
  finished_at: string | null;
  is_private: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  user_id: string;
  title_id: number;
  season_number: number | null;
  episode_number: number | null;
  content: string; // Markdown
  content_html: string | null;
  rating_overall: number;
  rating_criteria: RatingCriterion[];
  spoilers: boolean;
  visibility: ReviewVisibility;
  likes_count: number;
  comments_count: number;
  created_at: string;
  updated_at: string;
  // Joins
  user?: Profile;
  title?: Title;
  user_like?: boolean;
}

export interface Theory {
  id: string;
  user_id: string;
  title_id: number;
  type: TheoryType;
  name: string;
  canvas_json: TldrawStore | null;
  markdown_content: string | null;
  is_private: boolean;
  created_at: string;
  updated_at: string;
}

export interface RatingCriterion {
  name: string;
  value: number; // 0-10
  weight?: number; // default 1.0
  id?: string; // para critérios customizados
}

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  is_private: boolean;
  stats?: UserStats;
}

export interface UserStats {
  titles_count: { watched: number; watching: number; interested: number };
  reviews_count: number;
  theories_count: number;
  followers_count: number;
  following_count: number;
}
```

---

## Variáveis de Ambiente

### Client (Expo/Tauri)
```env
EXPO_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
EXPO_PUBLIC_TMDB_API_KEY=xxx
EXPO_PUBLIC_TMDB_IMAGE_BASE_URL=https://image.tmdb.org/t/p
```

### Server (Edge Functions)
```env
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
TMDB_API_KEY=xxx
TMDB_BASE_URL=https://api.themoviedb.org/3
```

---

## CI/CD Pipeline (GitHub Actions)

```yaml
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]
jobs:
  lint-typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
  
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
      - run: pnpm install --frozen-lockfile
      - run: pnpm test

  build-mobile:
    needs: [lint-typecheck, test]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: expo/action@v1
      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter mobile build:web
      - uses: actions/upload-artifact@v4
        with:
          name: web-build
          path: apps/mobile/dist

  build-desktop:
    needs: [lint-typecheck, test]
    runs-on: windows-latest # ou macOS-latest para assinar
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
      - uses: dtolnay/rust-toolchain@stable
      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter desktop build
      - uses: actions/upload-artifact@v4
        with:
          name: desktop-build
          path: apps/desktop/target/release/bundle

  deploy-preview:
    needs: build-mobile
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@v4
        with:
          name: web-build
          path: ./dist
      - uses: netlify/actions/cli@master
        with:
          args: deploy --dir=./dist --message="PR #${{ github.event.number }}"
        env:
          NETLIFY_AUTH_TOKEN: ${{ secrets.NETLIFY_AUTH_TOKEN }}
          NETLIFY_SITE_ID: ${{ secrets.NETLIFY_SITE_ID }}
```

---

## Próximos Passos (Ordem de Implementação)

1. **Monorepo Setup** — pnpm workspaces, TypeScript, ESLint, Prettier, Husky
2. **Supabase Project** — Criar projeto, rodar migrations, configurar Auth (Google OAuth)
3. **Packages Core** — Types, Supabase client, TMDB client, hooks (useAuth, useTitles, etc.)
4. **Packages UI** — Design System (tokens, componentes base: Button, Input, Card, Modal, Sheet, Avatar, Rating, MarkdownEditor, TldrawCanvas)
5. **App Mobile (Expo Router)** — Auth flow, Home/Feed, Search, Title Detail, Lists, Profile, Settings
6. **Edge Functions** — tmdb-sync, tmdb-search, render-markdown, notify
7. **Real-time** — Supabase Realtime subscriptions (reviews, theories, notifications)
8. **Desktop (Tauri)** — Config, build, assinatura, auto-update
9. **PWA** — Manifest, Service Worker, install prompt
10. **Polish** — Animações (Motion), empty states, error boundaries, loading skeletons
11. **Testes** — Unit (Vitest), E2E (Playwright/Detox), Visual (Chromatic)
12. **Deploy** — Supabase (prod), Netlify/Vercel (web), GitHub Releases (desktop)