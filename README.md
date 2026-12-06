---
tipo: projeto
atualizado: 2026-12-06
tags: [cinefolify, app, expo, supabase, tauri, tmdb]
---

# Cinefolify

**Aplicativo multiplataforma (iOS, Android, Web, Desktop) para gerenciar filmes/séries, reviews, teorias e rede social.**

## Visão

Um "Letterboxd + Obsidian + Reddit" para cinéfilos — onde você organiza o que assiste, escreve reviews com critérios personalizados, cria teorias em canvas infinito (estilo Obsidian) e compartilha com uma comunidade.

## Stack Decidida

| Camada | Tecnologia |
|--------|------------|
| **Frontend Mobile/Web** | Expo Router v3 (React Native + Web) |
| **Desktop** | Tauri v2 (Rust + WebView nativo) |
| **Backend/BaaS** | Supabase (Postgres + Auth + Realtime + Storage + Edge Functions) |
| **Estado + Cache** | TanStack Query v5 + Supabase Realtime |
| **API Externa** | TMDB (The Movie Database) |
| **Canvas/Teorias** | Tldraw (canvas infinito, nodes/arrows/notes) |
| **Autenticação** | Supabase Auth (email/senha + Google OAuth) |
| **Tipografia** | Syne (display) + DM Sans / Inter (corpo) — *anti-Inter-only* |
| **Paleta** | Terrosa/Orgânica — off-white, verde-oliva, terracota, azul-petróleo, cinzas quentes |
| **Animações** | Motion (framer-motion) — springs calibradas, stagger, prefers-reduced-motion |

## Modelo de Dados (Resumo)

```
User → Profile, Settings
Title (cache TMDB) → Movie/TV metadata
UserTitle → status (watched/watching/interested), progress, rating.custom[]
Review → title/episode, markdown, rating, spoilers, visibility
Theory → canvas (tldraw JSON) | markdown, por título
Follow → user ↔ user
Feed → reviews + theories + activity dos seguidos
Notification → like, comment, follow, mention
```

## MVP (v1.0) — Escopo

- [x] Auth: email/senha + Google OAuth + recuperação senha
- [x] Busca TMDB + cache local (title, seasons, episodes, images)
- [x] Listas: Assistidos / Assistindo / Interesse + progresso por episódio
- [x] Reviews: título inteiro OU episódio específico + nota geral + critérios customizados
- [x] Critérios: globais + por título (criar, editar, reordenar)
- [x] Teorias: Canvas infinito (Tldraw) + Markdown por título, múltiplas por título
- [x] Feed Social: seguir usuários, feed cronológico, like, comment
- [x] Notificações: in-app (like, comment, follow, mention)
- [x] Perfil público: avatar, bio, stats, reviews, teorias, listas
- [x] Export/Import: JSON + Markdown (reviews, teorias, listas)
- [x] Desktop: Tauri build assinado (Windows/macOS)
- [x] PWA: Installável no mobile/web

## Pós-MVP (v1.1+)

- [ ] IA: resumo de reviews, sugestões de filmes, detecção de spoilers
- [ ] Colaboração em canvas (multiplayer Tldraw)
- [ ] Listas colaborativas / watch parties
- [ ] Modo offline completo (WatermelonDB + sync)
- [ ] Apps TV (Apple TV, Android TV)
- [ ] API pública para terceiros

## Estrutura do Projeto (Monorepo)

```
cinefolify/
├── apps/
│   ├── mobile/          # Expo Router (iOS, Android, Web)
│   ├── desktop/         # Tauri v2 (Rust + WebView)
│   └── web/             # Build estático para PWA/hosting
├── packages/
│   ├── ui/              # Componentes compartilhados (React Native + Web)
│   ├── core/            # Types, schemas, utils, hooks
│   ├── api/             # Supabase client, TMDB client, Edge Functions
│   └── config/          # Tailwind, TypeScript, ESLint, Prettier configs
├── supabase/
│   ├── migrations/      # SQL migrations
│   ├── functions/       # Edge Functions (TMDB sync, notifications, etc.)
│   └── seed/            # Dados iniciais (critérios globais, etc.)
└── docs/
    ├── ARCHITECTURE.md
    ├── DECISIONS.md     # ADRs
    ├── API.md
    └── DEPLOY.md
```

## Convenções

- **Commits:** Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`)
- **Branches:** `main` (protegida), `develop`, `feature/*`, `fix/*`, `release/*`
- **PRs:** Template com checklist, review obrigatório, CI passing
- **Tipografia:** Syne (títulos) + DM Sans (corpo) — *nada de Inter puro*
- **Animações:** `stiffness: 280, damping: 24` (padrão), stagger `0.06s`
- **Reduced Motion:** Respeitar `prefers-reduced-motion: reduce` → disable springs, usar `duration: 0.15s`

## Links Úteis

- [TMDB API Docs](https://developer.themoviedb.org/docs)
- [Supabase Docs](https://supabase.com/docs)
- [Expo Router v3](https://expo.github.io/router/docs/)
- [Tauri v2](https://v2.tauri.app/)
- [Tldraw](https://tldraw.com/)
- [TanStack Query v5](https://tanstack.com/query/latest)
- [Motion](https://motion.dev/)

---

> **Registrado em:** 2026-12-06  
> **Próxima ação:** Configurar GitHub CLI + criar repositório + primeiro commit