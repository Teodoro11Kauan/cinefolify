# Cinefolify

> **Your cinematic second brain.** Track what you watch, write reviews with custom criteria, build theories on infinite canvas, connect with fellow cinephiles.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Platform](https://img.shields.io/badge/Platform-iOS%20%7C%20Android%20%7C%20Web%20%7C%20Desktop-blue.svg)]()
[![Built with Expo](https://img.shields.io/badge/Built%20with-Expo-000020?logo=expo)](https://expo.dev)
[![Powered by Supabase](https://img.shields.io/badge/Powered%20by-Supabase-3ECF8E?logo=supabase)](https://supabase.com)
[![Tauri v2](https://img.shields.io/badge/Tauri-v2-24C8DB?logo=tauri)](https://tauri.app)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🎬 **Smart Tracking** | Add movies/series from TMDB — auto-fetch posters, seasons, episodes, cast |
| 📝 **Rich Reviews** | Rate overall (0–10) + custom criteria (Script, Acting, Cinematography, Score…) — weighted average |
| ♾️ **Infinite Canvas Theories** | Obsidian-style canvas (Tldraw) per title — notes, arrows, images, zoom/pan, Markdown export |
| 👥 **Social Feed** | Follow users, chronological feed of reviews/theories, likes, comments, notifications |
| 📱 **Truly Cross-Platform** | iOS, Android, Web (PWA), Windows, macOS, Linux — single React codebase |
| 🔒 **Privacy First** | Your data, your rules — export anytime (JSON + Markdown), LGPD/GDPR ready |
| 🎨 **Editorial Design** | Syne + DM Sans typography, earth-tone palette, Motion animations, reduced-motion respect |

---

## 🏗 Architecture

```
cinefolify/
├── apps/
│   ├── mobile/          # Expo Router (iOS, Android, Web)
│   ├── desktop/         # Tauri v2 (Rust + WebView)
│   └── web/             # Static export for hosting
├── packages/
│   ├── ui/              # Design System (shared components)
│   ├── core/            # Types, hooks, utils, schemas
│   ├── api/             # Supabase client, TMDB client, Edge Functions
│   └── config/          # Tailwind, TSConfig, ESLint, Prettier configs
├── supabase/
│   ├── migrations/      # SQL migrations
│   ├── functions/       # Edge Functions (Deno)
│   └── seed/            # Initial data
└── docs/
```

**Stack:** Expo Router v3 · Supabase (Postgres + Auth + Realtime + Edge) · TanStack Query v5 · TMDB API · Tldraw · Tauri v2 · Motion · pnpm Monorepo

---

## 🚀 Quick Start

### Prerequisites
- Node.js ≥ 20
- pnpm ≥ 9 (`corepack enable pnpm`)
- Supabase CLI (`brew install supabase/tap/supabase` or `npm i -g supabase`)
- Expo CLI (`npm i -g @expo/cli`)
- Rust (for Tauri: `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`)

### 1. Clone & Install
```bash
git clone https://github.com/kauan-teodoro/cinefolify.git
cd cinefolify
pnpm install
```

### 2. Environment Setup
```bash
# Copy example env files
cp apps/mobile/.env.example apps/mobile/.env
cp apps/desktop/.env.example apps/desktop/.env
cp supabase/.env.example supabase/.env

# Fill in your keys:
# - EXPO_PUBLIC_SUPABASE_URL
# - EXPO_PUBLIC_SUPABASE_ANON_KEY
# - EXPO_PUBLIC_TMDB_API_KEY (get from themoviedb.org)
```

### 3. Local Supabase (Optional)
```bash
supabase start
# Runs Postgres, Auth, Realtime, Storage, Studio on localhost:54323
```

### 4. Run Development
```bash
# Mobile/Web (Expo)
pnpm dev:mobile

# Desktop (Tauri) - separate terminal
pnpm dev:desktop
```

---

## 📱 Platform Support

| Platform | Status | Build Command |
|----------|--------|---------------|
| iOS | ✅ | `eas build --platform ios` |
| Android | ✅ | `eas build --platform android` |
| Web (PWA) | ✅ | `pnpm build:mobile` |
| Windows | ✅ | `pnpm build:desktop` (Windows runner) |
| macOS | ✅ | `pnpm build:desktop` (macOS runner) |
| Linux | ✅ | `pnpm build:desktop` (Linux runner) |

---

## 🗄 Database Schema (Supabase/PostgreSQL)

Key tables:
- `profiles` — user profiles (extends `auth.users`)
- `titles` — TMDB cache (movies + TV)
- `user_titles` — user lists (watched/watching/interested) + progress + ratings
- `reviews` — reviews (title or episode) + markdown + custom criteria
- `theories` — canvas (Tldraw JSON) or markdown per title
- `follows` — social graph
- `likes` / `comments` — engagement
- `notifications` — in-app notifications
- `rating_criteria` — global + user-custom criteria

[Full Schema →](ARCHITECTURE.md#schema-do-banco-supabasepostgresql)

---

## 🔧 Development

### Commands
```bash
pnpm dev:mobile        # Expo dev server (iOS/Android/Web)
pnpm dev:desktop       # Tauri dev (hot reload)
pnpm build:mobile      # Build web (shared for Tauri)
pnpm build:desktop     # Build desktop binaries
pnpm lint              # Lint all packages
pnpm typecheck         # TypeScript check all
pnpm test              # Run tests
pnpm format            # Prettier format
pnpm db:push           # Push migrations to Supabase
pnpm functions:deploy  # Deploy Edge Functions
```

### Code Style
- **TypeScript** strict mode
- **ESLint** (flat config) + **Prettier** + **Tailwind CSS** plugin
- **Conventional Commits** (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`)
- **Husky** pre-commit hooks (lint-staged)

---

## 📦 Deployment

| Target | Platform | Pipeline |
|--------|----------|----------|
| Web/PWA | Netlify / Vercel | GitHub Actions → Preview/Prod |
| iOS | TestFlight / App Store | EAS Build → Submit |
| Android | Play Console | EAS Build → Submit |
| Desktop | GitHub Releases | GitHub Actions (Windows/macOS/Linux matrix) |
| Supabase | Supabase Cloud | CLI `db push` + `functions deploy` |

---

## 🤝 Contributing

1. Fork & clone
2. Create feature branch (`git checkout -b feat/amazing-feature`)
3. Commit (`git commit -m 'feat: add amazing feature'`)
4. Push & open PR
5. Ensure CI passes + review approved

See [CONTRIBUTING.md](CONTRIBUTING.md) for details.

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

## 🙏 Acknowledgments

- **TMDB** — Movie/TV metadata & images
- **Supabase** — Backend platform
- **Expo** — Universal React framework
- **Tauri** — Tiny desktop apps
- **Tldraw** — Infinite canvas
- **Motion** — Animation library
- **Syne** (Bonnie Shaver) & **DM Sans** (Colophon) — Typefaces

---

> Made with ☕ by [Kauan Teodoro](https://github.com/kauan-teodoro) — Part of the **Segundo Cérebro** project.