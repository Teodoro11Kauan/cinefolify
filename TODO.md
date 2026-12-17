---
tipo: tarefa
atualizado: 2026-12-16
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

## Sprint 1 — Core Features (Semana 3-5) ✅ código pronto (2026-12-16)

> Mobile e desktop completos no branch `feat/sprint-1-completo` (PR para `master`).
> **Depende do Kauan:** aplicar as migrations `20261215120000` e `20261215130000`, publicar as Edge Functions e testar no aparelho. Nada disso foi feito ainda.

### Autenticação & Onboarding
- [x] 🟢 Login/Cadastro (validação, força da senha, disponibilidade do @, "esqueci a senha")
- [ ] 🟡 Google OAuth: código pronto (mobile e web); falta ligar o provedor no Supabase. No Tauri empacotado precisa de deep link
- [x] 🟢 Confirmação de email (reenviar) + redefinir senha (`/auth/reset`)
- [x] 🟢 Onboarding: username único, avatar, nome, bio, gêneros
- [x] 🟢 `useAuth` + rotas protegidas (mobile e desktop)

### TMDB Integration
- [x] 🟢 `packages/api` client tipado (busca, detalhes, temporadas), com proxy opcional
- [ ] 🟡 Edge Function `tmdb` (proxy + cache em tabela + limite por IP): pronta, falta deploy
- [ ] 🟡 Edge Function `tmdb-sync` (atualiza títulos com +7 dias): pronta, falta deploy e agendar o cron
- [x] 🟢 Hooks de busca, detalhes e temporadas
- [x] 🟢 Pôster/backdrop com cache (expo-image no mobile)

### Listas do Usuário (UserTitles)
- [x] 🟢 Minhas Listas com abas por status e contagens
- [x] 🟢 Adicionar/editar: status, nota única ou por critérios, notas privadas, remover
- [x] 🟢 Progresso: episódio, temporada inteira e "próximo episódio"
- [x] 🟢 Filtros: tipo, gênero, ano, nota mínima, "não assistidos"
- [x] 🟢 Ordenação: recentes, nota, título, lançamento, progresso
- [x] 🟢 Estatísticas: total, tempo assistido, gêneros favoritos
- [x] 🟢 Export/Import JSON (pular ou sobrescrever, com progresso e resumo)

### Reviews
- [x] 🟢 Review do título inteiro ou de um episódio
- [x] 🟢 Editor Markdown (barra, prévia, rascunho automático; desktop com preview lado a lado e Ctrl+B/I)
- [x] 🟢 Nota geral (0–10, passo 0,5) ou por critérios com peso
- [x] 🟢 Spoiler (review inteira e `||trecho||`) + visibilidade
- [x] 🟢 Editar/excluir a própria
- [x] 🟢 Curtir + comentários (dono do conteúdo pode moderar)
- [x] 🟢 Compartilhar nativo

### Teorias (Canvas + Markdown)
- [x] 🟢 Aba "Teorias" no título e no perfil
- [x] 🟢 Teoria em texto (mobile e desktop)
- [x] 🟢 **Quadro (tldraw) no desktop**: autosave 2 s, tela cheia, export PNG/SVG/JSON/Markdown. No mobile mostra o texto do quadro
- [ ] 🟡 Licença do tldraw: sem chave aparece a marca d'água (decisão do Kauan, ADR-019)
- [x] 🟢 Visibilidade + curtir/comentar/compartilhar
- [x] 🟢 Proteção de spoiler: autor diz até qual episódio a teoria vai e o app cobre para quem não chegou lá (ADR-025)
- [ ] 🔴 Aplicar a migration `20261217120000_theory_spoiler_scope.sql` antes de publicar a ADR-025

---

## Sprint 2 — Social & Feed (Semana 6-8)

### Perfil & Seguir
- [x] 🟢 Perfil público (`/u/:username`): avatar, bio, contagens, abas Reviews/Teorias/Estante (adiantado na Sprint 1)
- [x] 🟢 Editar perfil + upload de avatar (bucket `avatars`)
- [x] 🟢 Seguir/deixar de seguir + listas de seguidores/seguindo, com busca por nome ou @usuário
- [ ] ⚪ Capa e links no perfil
- [ ] ⚪ Perfil privado (aprovar seguidores)

### Feed (Home)
- [x] 🟢 Feed cronológico de reviews + teorias, "Quem eu sigo" / "Todo mundo"
- [ ] ⚪ Filtros: "Reviews", "Teorias", "Populares"
- [x] 🟢 Paginação por cursor (scroll infinito)
- [x] 🟢 Puxar para atualizar
- [x] 🟢 Estado vazio
- [x] 🟢 Sugestões de quem seguir (quem segue você, amigos de amigos, contas novas)
- [ ] ⚪ Realtime: novos posts sem atualizar

### Notificações
- [ ] ⚪ Sino + contador
- [ ] ⚪ Lista (curtida, comentário, seguidor, menção, resposta)
- [ ] ⚪ Marcar como lida (uma + todas)
- [ ] ⚪ Deep link: toque abre review/teoria/perfil
- [ ] ⚪ Push (Expo Push + Edge Function) — *opcional v1.1*

### Busca Global
- [ ] 🟡 Títulos e pessoas prontos; falta Reviews + Teorias
- [x] 🟢 Buscas recentes + em alta
- [ ] ⚪ Filtros avançados na busca (tipo já existe; gênero, ano, nota)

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

> **Atualizado:** 2026-12-16  
> **Próxima ação:** aplicar as migrations, publicar as Edge Functions, testar no aparelho e fazer o merge do PR da Sprint 1. Depois: notificações (Sprint 2).