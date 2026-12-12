---
tipo: tarefa
atualizado: 2026-12-06
tags: [cinefolify, todo, backlog, sprint]
---

# Cinefolify — Backlog & Sprint Plan

> **Legenda:** 🟢 Pronto | 🟡 Em andamento | 🔴 Bloqueado | ⚪ Pendente | 🎯 Sprint Atual

---

## Sprint 0 — Fundação (Semana 1-2)

### Monorepo & Config
- [ ] 🎯 Inicializar monorepo `cinefolify` com pnpm workspaces
- [ ] 🎯 Configurar TypeScript (root + packages), ESLint (flat config), Prettier, Husky (pre-commit)
- [ ] 🎯 Setup `packages/config` (Tailwind, TSConfig bases, ESLint configs compartilhados)
- [ ] 🎯 Configurar GitHub Actions CI (lint, typecheck, test)
- [ ] 🎯 Criar repositório GitHub + primeiro commit

### Supabase Project
- [ ] 🎯 Criar projeto Supabase (org/pessoal)
- [ ] 🎯 Configurar Auth: Email/Senha + Google OAuth (redirect URLs)
- [ ] 🎯 Rodar migrations iniciais (schema do ARCHITECTURE.md)
- [ ] 🎯 Configurar RLS policies
- [ ] 🎯 Criar Edge Functions stubs: `tmdb-search`, `tmdb-sync`, `render-markdown`, `notify`
- [ ] 🎯 Configurar variáveis de ambiente (local + CI)
- [ ] 🎯 Testar conexão client → Supabase

### Design System Base (packages/ui)
- [ ] 🎯 Tokens: cores (light/dark), spacing, radius, shadows, z-index
- [ ] 🎯 Tipografia: Syne + DM Sans + JetBrains Mono (variable fonts, `@fontsource-variable`)
- [ ] 🎯 Componentes base: `Box`, `Text`, `Button`, `Input`, `Textarea`, `Card`, `Avatar`, `Badge`, `Separator`
- [ ] 🎯 Feedback: `Toast` (Sonner), `Modal`, `Sheet`, `AlertDialog`, `Tooltip`, `Skeleton`
- [ ] 🎯 Formulários: `FormField`, `Select`, `Checkbox`, `Radio`, `Switch`, `Slider` (rating 0-10)
- [ ] 🎯 Navegação: `TabBar`, `Header`, `BackButton`, `Pagination`
- [ ] 🎯 Motion wrappers: `FadeIn`, `SlideUp`, `ScaleIn`, `StaggerContainer`, `LayoutTransition`
- [ ] 🎯 `MarkdownEditor` (toolbar, preview, shortcuts, auto-save)
- [ ] 🎯 `RatingStars` / `RatingCriteriaPicker` (drag-reorder, custom criteria)
- [ ] 🎯 `TldrawCanvas` (lazy-loaded, wrapper React)

---

## Sprint 1 — Core Features (Semana 3-5)

### Autenticação & Onboarding
- [ ] ⚪ Tela Login/Register (email, senha, validação, "esqueci senha")
- [ ] ⚪ Google OAuth flow (Expo + Web)
- [ ] ⚪ Email verification + password reset flow
- [ ] ⚪ Onboarding: username único, avatar, interesses (gêneros)
- [ ] ⚪ `useAuth` hook + `AuthProvider` + protected routes

### TMDB Integration
- [ ] ⚪ `packages/api/tmdb.ts` — client tipado (busca, detalhes, imagens, temporadas)
- [ ] ⚪ Edge Function `tmdb-search` (proxy + cache 24h + rate limit)
- [ ] ⚪ Edge Function `tmdb-sync` (cron diário: populares, airing today, detalhes completos)
- [ ] ⚪ Hook `useTitleSearch(query)` + `useTitleDetails(id)` + `useTitleSeasons(id)`
- [ ] ⚪ Image component otimizado (blur placeholder, sizes, priority)

### Listas do Usuário (UserTitles)
- [ ] ⚪ Tela "Minhas Listas" (tabs: Assistidos | Assistindo | Interesse)
- [ ] ⚪ Adicionar título → Modal: status, progresso (season/ep), nota, critérios, notas privadas
- [x] 🟢 Editar progresso: marcar episódio, temporada inteira e "próximo episódio" (swipe fica para depois)
- [ ] ⚪ Filtros: gênero, ano, status, nota, "não assistidos"
- [ ] ⚪ Ordenação: recém adicionado, nota, título, data lançamento, progresso
- [ ] ⚪ Estatísticas: total, tempo assistido, gêneros favoritos, ano favorito
- [ ] ⚪ Export/Import listas (JSON)

### Reviews
- [x] 🟢 Tela de Review (título inteiro OU episódio específico)
- [ ] ⚪ Editor Markdown completo (toolbar, preview split, auto-save draft)
- [ ] 🟡 Nota geral (0-10, step 0.5) pronta; critérios pendentes
- [x] 🟢 Spoiler toggle + Visibilidade (Público/Seguidores/Privado)
- [ ] ⚪ Preview antes de publicar
- [ ] 🟡 Editar/Excluir review própria (excluir pronto; editar falta)
- [ ] ⚪ Like/Unlike + Comment thread
- [ ] ⚪ Share nativo (Web Share API / React Native Share)

### Teorias (Canvas + Markdown)
- [x] 🟢 Aba "Teorias" na tela do título
- [ ] ⚪ Lista de teorias do usuário para aquele título
- [ ] 🟡 Criar teoria: Markdown pronto; Canvas pendente (Tldraw não roda em RN)
- [ ] ⚪ **Canvas (Tldraw):** notes, arrows, shapes, images, text, zoom/pan, shortcuts
- [ ] ⚪ Auto-save (debounce 2s) → Supabase
- [ ] ⚪ Export: PNG, SVG, JSON, Markdown
- [ ] ⚪ Markdown editor (mesmo componente de review)
- [ ] ⚪ Visibilidade (Público/Seguidores/Privado)
- [ ] ⚪ Like/Comment/Share

---

## Sprint 2 — Social & Feed (Semana 6-8)

### Perfil & Seguir
- [ ] ⚪ Perfil público: avatar, cover, bio, stats, tabs (Reviews, Teorias, Listas, Seguidores)
- [ ] ⚪ Editar perfil (avatar upload → Supabase Storage, cover, bio, links)
- [ ] ⚪ Seguir/Deixar de seguir (button + count)
- [ ] ⚪ Lista Seguidores / Seguindo (modal com search)
- [ ] ⚪ Perfil privado (aprovar seguidores)

### Feed (Home)
- [ ] ⚪ Feed cronológico: Reviews + Teorias + Activity dos seguidos
- [ ] ⚪ Filtros: "Todos", "Reviews", "Teorias", "Populares"
- [ ] ⚪ Cursor pagination (infinite scroll)
- [ ] ⚪ Pull-to-refresh
- [ ] ⚪ Empty state: "Siga pessoas para ver conteúdo" + sugestões
- [ ] ⚪ Realtime: novos posts aparecem sem refresh

### Notificações
- [ ] ⚪ Bell icon + badge count
- [ ] ⚪ Lista notificações (Like, Comment, Follow, Mention, Reply)
- [ ] ⚪ Marcar como lida (individual + todas)
- [ ] ⚪ Deep link: tap → abre review/teoria/perfil
- [ ] ⚪ Push notifications (Expo Push + Supabase Edge Function) — *opcional v1.1*

### Busca Global
- [ ] ⚪ Busca unificada: Títulos (TMDB) + Usuários + Reviews + Teorias
- [ ] ⚪ Recent searches + Trending searches
- [ ] ⚪ Filtros avançados (tipo, gênero, ano, nota)

---

## Sprint 3 — Desktop & Polish (Semana 9-11)

### Tauri Desktop App
- [ ] ⚪ `apps/desktop` — Tauri v2 init (`cargo tauri init`)
- [ ] ⚪ Config `tauri.conf.json` (identifier, windows, security CSP, allowlist)
- [ ] ⚪ Shared web build: `pnpm --filter mobile build:web` → `apps/desktop/src`
- [ ] ⚪ Rust side: system tray, native menu, file associations (.cinefolify export)
- [ ] ⚪ Auto-updater (GitHub Releases)
- [ ] ⚪ Code signing: Windows (certificado) + macOS (Developer ID + Notarization)
- [ ] ⚪ Build matrices: Windows (msi/nsis), macOS (dmg/app), Linux (AppImage/deb/rpm)
- [ ] ⚪ Testar: WebView2 (Win), WebKit (macOS/Linux)

### PWA (Progressive Web App)
- [ ] ⚪ `webmanifest` (name, icons, theme_color, display: standalone)
- [ ] ⚪ Service Worker (Workbox: precache, runtime caching, offline fallback)
- [ ] ⚪ Install prompt customizado
- [ ] ⚪ Shortcuts: "Nova Review", "Buscar", "Minhas Listas"

### Animações & UX Polish
- [ ] ⚪ Shared Layout Transitions: List → Detail (hero image, title)
- [ ] ⚪ Stagger em listas (0.06s), modais (spring gentle), tabs (slide)
- [ ] ⚪ Skeleton loaders em todas as telas de dados
- [ ] ⚪ Empty states ilustrados (SVG custom)
- [ ] ⚪ Error boundaries + retry toast
- [ ] ⚪ `prefers-reduced-motion` → disable springs, duration 0.15s
- [ ] ⚪ Haptic feedback (Expo Haptics) em botões, pulls, swipes
- [ ] ⚪ Keyboard shortcuts (Web): `/` buscar, `n` nova review, `g h` home, `?` help

### Acessibilidade
- [ ] ⚪ Semantic HTML/RNA (heading hierarchy, landmarks, roles)
- [ ] ⚪ Focus visible (outline custom, não `outline: none`)
- [ ] ⚪ ARIA labels em icon buttons, tabs, modais
- [ ] ⚪ Color contrast WCAG AA (testado)
- [ ] ⚪ Screen reader test (VoiceOver, TalkBack, NVDA)
- [ ] ⚪ Dynamic Type / Font scaling support

---

## Sprint 4 — Testes, Deploy & Launch (Semana 12-13)

### Testes
- [ ] ⚪ Unit: `packages/core` (utils, hooks, calculations) — Vitest
- [ ] ⚪ Component: `packages/ui` (React Testing Library)
- [ ] ⚪ Integration: Auth flow, TMDB sync, Review CRUD — Vitest + MSW
- [ ] ⚪ E2E: Critical paths (Playwright Web + Detox Mobile)
- [ ] ⚪ Visual: Chromatic (Storybook) — componentes UI

### Deploy & Infra
- [ ] ⚪ Supabase Production Project (separado do dev)
- [ ] ⚪ Migrações prod (`supabase db push` + backup)
- [ ] ⚪ Edge Functions deploy (prod secrets)
- [ ] ⚪ Netlify/Vercel: Web deploy (preview + prod)
- [ ] ⚪ EAS Build: iOS (TestFlight) + Android (Play Console Internal)
- [ ] ⚪ GitHub Releases: Desktop assets assinados
- [ ] ⚪ Custom domain + SSL (cinefolify.app)
- [ ] ⚪ Analytics: Plausible / PostHog (privacy-first)
- [ ] ⚪ Error tracking: Sentry (source maps upload)

### Documentação & Launch
- [ ] ⚪ README GitHub (badges, screenshots, install, contributing)
- [ ] ⚪ CHANGELOG.md (Keep a Changelog)
- [ ] ⚪ CONTRIBUTING.md
- [ ] ⚪ Docs site (VitePress/Nextra): Guia usuário, API, Self-host
- [ ] ⚪ Landing page (marketing) — separada do app
- [ ] ⚪ Press kit (logos, screenshots, description)
- [ ] ⚪ Launch checklist final

---

## Backlog Pós-Launch (v1.1+)

### IA & Smart Features
- [ ] 📦 Resumo automático de reviews longas (Edge Function + LLM)
- [ ] 📦 Detecção de spoilers (classificador)
- [ ] 📦 Recomendações personalizadas (collaborative filtering + content-based)
- [ ] 📦 "Semelhante a..." na tela do título
- [ ] 📦 Geração de teoria starter (prompt + canvas template)

### Colaboração
- [ ] 📦 Canvas multiplayer (Tldraw sync + Supabase Realtime / Yjs)
- [ ] 📦 Listas colaborativas (vários usuários editam)
- [ ] 📦 Watch parties (sync playback + chat)
- [ ] 📦 Comentários em tempo real (typing indicator)

### Plataforma
- [ ] 📦 Offline-first completo (WatermelonDB + sync adapter)
- [ ] 📦 Apple TV / Android TV app
- [ ] 📦 API pública (REST + GraphQL) para terceiros
- [ ] 📦 Webhooks para integrações (Notion, Discord, Zapier)
- [ ] 📦 Plugin system (temas, widgets, exportadores)

### Monetização (se decidir)
- [ ] 📦 Pro tier: Canvas ilimitado, IA, sync prioridade, analytics avançados
- [ ] 📦 Tip jar / Support the dev
- [ ] 📦 Marketplace: templates de teoria, critérios comunitários

---

## Métricas de Sucesso (KPIs)

| Métrica | Target v1.0 (3 meses) |
|---------|----------------------|
| Usuários registrados | 1.000 |
| MAU (Monthly Active) | 300 |
| Reviews criadas | 5.000 |
| Teorias criadas | 1.000 |
| Retenção D7 | > 25% |
| Retenção D30 | > 15% |
| Crash-free sessions | > 99.5% |
| App Store rating | > 4.5 ⭐ |
| Build time (CI) | < 10 min |

---

## Comandos Úteis (Cheatsheet)

```bash
# Monorepo
pnpm install                          # Install all
pnpm --filter mobile dev              # Expo dev server
pnpm --filter mobile build:web        # Build web (shared para Tauri)
pnpm --filter desktop dev             # Tauri dev (hot reload)
pnpm --filter desktop build           # Tauri build (release)
pnpm --filter ui storybook            # Storybook UI package
pnpm lint                             # Lint all packages
pnpm typecheck                        # TypeScript all packages
pnpm test                             # Test all packages

# Supabase
supabase start                        # Local dev stack
supabase db push                      # Push migrations to remote
supabase functions deploy             # Deploy Edge Functions
supabase gen types typescript --project-id XXX > packages/core/src/db.types.ts

# Git
gh repo create cinefolify --private --source=. --push
gh secret set SUPABASE_URL --body "https://xxx.supabase.co"
gh secret set SUPABASE_SERVICE_ROLE_KEY --body "eyJ..."
```

---

> **Atualizado:** 2026-12-06  
> **Próxima ação:** Configurar GitHub CLI (`gh auth login`) → Criar repositório → Primeiro commit com estrutura base