---
tipo: documento
atualizado: 2026-12-15
tags: [cinefolify, adr, decisoes, arquitetura]
---

# Cinefolify — Architecture Decision Records (ADRs)

> Formato: **Título** → **Contexto** → **Decisão** → **Consequências** → **Alternativas Consideradas**

---

## ADR-001: Monorepo com pnpm Workspaces

**Data:** 2026-12-06  
**Status:** Aceito

### Contexto
Precisamos compartilhar código entre: app mobile (Expo), app desktop (Tauri), web (Expo Web), packages UI, core, API, config.

### Decisão
Usar **pnpm workspaces** com estrutura:
```
cinefolify/
├── apps/mobile, apps/desktop, apps/web
├── packages/ui, packages/core, packages/api, packages/config
├── supabase/
└── package.json (root)
```

### Consequências
- ✅ Install único (`pnpm install` na raiz)
- ✅ Hoisting eficiente, disk space otimizado
- ✅ Versionamento sincronizado de deps compartilhadas
- ✅ `pnpm --filter <pkg> <cmd>` para comandos por package
- ⚠️ Curva de aprendizado p/ quem não conhece pnpm
- ⚠️ Turbo/Nx não necessários agora (complexidade extra)

### Alternativas
- **Nx/Turbo** — overkill para 4-5 packages
- **Yarn Workspaces** — mais lento, hoisting menos eficiente
- **Repos separados** — duplicação de config, versionamento doloroso

---

## ADR-002: Expo Router v3 (File-based Routing)

**Data:** 2026-12-06  
**Status:** Aceito

### Contexto
Precisamos de roteamento unificado iOS/Android/Web com deep linking, tabs, stack, modals, auth flow.

### Decisão
**Expo Router v3** (baseado em Next.js App Router) — arquivo = rota.

```
apps/mobile/app/
├── (auth)/login.tsx, register.tsx
├── (tabs)/
│   ├── _layout.tsx
│   ├── index.tsx (Home/Feed)
│   ├── search.tsx
│   ├── lists.tsx
│   └── profile.tsx
├── title/[id].tsx
├── title/[id]/review.tsx
├── title/[id]/theory.tsx
├── settings.tsx
└── _layout.tsx (root)
```

### Consequências
- ✅ Type-safe routes (`href={/title/${id}}` validado em compile time)
- ✅ Shared code Web/Native (mesmo router)
- ✅ Deep linking nativo (`cinefolify://title/123`)
- ✅ Static rendering para Web (SEO, performance)
- ✅ Auth patterns built-in (layout groups `(auth)`, `(tabs)`)
- ⚠️ Migração de React Navigation v6 requer atenção

### Alternativas
- **React Navigation v6** — manual, sem type-safety de rotas, web limitado
- **Next.js + Capacitor** — dois codebases (web vs native)
- **Remix + React Native** — experimental, pouco suporte

---

## ADR-003: Supabase como Backend (BaaS)

**Data:** 2026-12-06  
**Status:** Aceito

### Contexto
Precisamos: Auth (email + Google), Postgres, Realtime, Storage, Edge Functions, Row Level Security. Open source, self-hostable.

### Decisão
**Supabase** — Postgres gerenciado + ferramentas integradas.

### Consequências
- ✅ SQL nativo (powerful queries, indexes, triggers, functions)
- ✅ Auth completo (OAuth, MFA, recovery, sessions)
- ✅ Realtime via PostgreSQL WAL (subscriptions WebSocket)
- ✅ Edge Functions (Deno) para lógica server-side
- ✅ Storage com CDN + transformações de imagem
- ✅ Self-hostable (Docker) se precisar sair da nuvem
- ✅ Generous free tier (500MB DB, 2GB bandwidth, 50k MAU)
- ⚠️ Vendor lock-in parcial (Realtime, Auth, Edge Functions)
- ⚠️ Cold starts em Edge Functions (mitigar com keep-warm)

### Alternativas
- **Convex** — TypeScript end-to-end, mas proprietário, sem SQL
- **Appwrite** — Open source, mas menos maduro, Realtime limitado
- **PocketBase** — Single binary, Go, mas sem managed hosting
- **Firebase** — NoSQL, vendor lock-in forte, custos imprevisíveis
- **Custom Node/Go + Postgres** — Months de dev, manutenção contínua

---

## ADR-004: TanStack Query v5 + Supabase Realtime (Online-First)

**Data:** 2026-12-06  
**Status:** Aceito

### Contexto
Cache, dedup, stale-while-revalidate, optimistic updates, sync com server.

### Decisão
**TanStack Query v5** para cache/client-state + **Supabase Realtime** para push updates. Sem offline-first no MVP.

### Consequências
- ✅ DevTools excelentes, cache inspection
- ✅ Optimistic updates fáceis (`onMutate`, `onError`, `onSettled`)
- ✅ Realtime subscriptions → `queryClient.setQueryData` → UI reativa
- ✅ Background refetch, dedup, retry, pagination helpers
- ✅ Server Components ready (futuro)
- ❌ Offline não suportado nativamente (precisa WatermelonDB/RxDB)
- ❌ Conflitos de sync offline não tratados

### Alternativas
- **WatermelonDB** — Offline-first real, SQLite, sync adapter complexo
- **RxDB** — RxJS, CouchDB sync, pesado para RN
- **Legend-State + Custom Sync** — Controle total, muito boilerplate
- **Redux Toolkit Query** — Menos DX que TanStack Query

---

## ADR-005: TMDB (The Movie Database) como Fonte de Dados

**Data:** 2026-12-06  
**Status:** Aceito

### Contexto
Precisamos: busca, detalhes, imagens, créditos, temporadas/episódios, ratings. Gratuito para uso não-comercial.

### Decisão
**TMDB API v3** + cache local em `titles` table. Edge Function `tmdb-search` como proxy (rate limit, cache, transform).

### Consequências
- ✅ Dados completos, atualizados, comunidade ativa
- ✅ Imagens CDN (`image.tmdb.org/t/p/w500/...`)
- ✅ Gratuito (atribuição necessária)
- ✅ GraphQL não oficial disponível se precisar
- ⚠️ Rate limit: 40 req/10s (IP) — proxy resolve
- ⚠️ Alguns campos faltam (streaming providers — precisa JustWatch API paga)
- ⚠️ Termos: não comercial, cache permitido, exibir logo TMDB

### Alternativas
- **TVMaze** — Só TV, menos dados de filme
- **OMDb** — Pago para uso além de 1k req/dia
- **Trakt** — Focus em tracking, não metadata
- **Custom scraping** — Frágil, legal issues

---

## ADR-006: Tldraw para Canvas de Teorias

**Data:** 2026-12-06  
**Status:** Aceito (Provisório)

### Contexto
Canvas infinito estilo Obsidian: notes, arrows, shapes, images, zoom/pan, shortcuts, export JSON/PNG.

### Decisão
**Tldraw** (v2+) — MIT-compatível para open source, performático, extensível.

### Consequências
- ✅ Pronto: notes, arrows, shapes, images, text, selection, zoom/pan
- ✅ Serialização JSON nativa (`editor.getPageState()`)
- ✅ React component `<Tldraw />` ou headless `createTldraw()`
- ✅ Plugins: grid, snap, custom shapes, collaboration (futuro)
- ✅ Performance: WebGL renderer, viewport culling
- ⚠️ Licença: TLdraw License (grátis p/ open source, pago p/ comercial fechado)
- ⚠️ Bundle size ~200kb gz (code-split com `React.lazy`)

### Alternativas
- **React Flow (@xyflow/react)** — MIT puro, nodes/edges, mas build notes/toolbar do zero
- **Excalidraw** — Hand-drawn feel, colaborativo, mas menos "diagram-as-code"
- **Custom SVG + PointerEvents** — Zero deps, meses de dev
- **Fabric.js** — Canvas API antiga, menos React-native

> **Nota:** Se virar comercial fechado, migrar para React Flow (1-2 semanas).

---

## ADR-007: Tauri v2 para Desktop Nativo

**Data:** 2026-12-06  
**Status:** Aceito

### Contexto
App desktop instalável (Windows/macOS/Linux) a partir do codebase Web/Expo.

### Decisão
**Tauri v2** — Rust backend + WebView nativo (WebView2 Windows, WebKit macOS/Linux).

### Consequências
- ✅ Binário pequeno (~5-10MB vs 80MB+ Electron)
- ✅ Rust backend: file system, system tray, auto-update, native menus
- ✅ WebView do SO (sem Chromium embedded) — menos RAM, mais seguro
- ✅ Assinatura Apple/Windows nativa (notarization, code signing)
- ✅ Auto-update built-in (GitHub Releases / custom endpoint)
- ✅ Sidecar: binários Rust auxiliares se precisar
- ⚠️ Rust learning curve (básico para config)
- ⚠️ WebView differences (testar no Windows + macOS)
- ⚠️ iOS/Android não suportado (usa Expo para mobile)

### Alternativas
- **Wails** — Go + WebView, similar, mas menos ecossistema
- **Electron** — Maduro, mas pesado, RAM alta, security surface grande
- **PWA Only** — Instalável no Chrome/Edge, mas sem system tray, file access limitado, no App Store
- **Flutter/React Native Windows/macOS** — Codebase separado

---

## ADR-008: Tipografia — Syne (Display) + DM Sans (Corpo)

**Data:** 2026-12-06  
**Status:** ⛔ Substituída pela ADR-016 (identidade da marca)

### Contexto
Regra anti-"cara de IA": proibido Inter/SF Pro/Plus Jakarta Sans como única fonte.

### Decisão
| Uso | Fonte | Peso | Variable Font |
|-----|-------|------|---------------|
| Títulos, Hero, Números grandes | **Syne** | 400-800 | ✅ |
| UI Labels, Botões, Metadata | **Syne** | 500-600 | ✅ |
| Corpo, Reviews, Textos longos | **DM Sans** | 400-600 | ✅ |
| Código, Monoespaçado | **JetBrains Mono** | 400-500 | ✅ |

Todas via `@fontsource-variable` (self-hosted, preload).

### Consequências
- ✅ Personalidade editorial (Syne = display único, geométrico)
- ✅ Legibilidade longa (DM Sans = humanist, open apertures)
- ✅ Variable fonts = 1 arquivo por família (~50kb cada)
- ✅ Fallback system fonts se falhar
- ⚠️ Syne não tem itálico (usar DM Sans itálico para ênfase)

### Alternativas
- **Recoleta / Ogg / Clarenton** — Mais editorial, mas pagas/licença complexa
- **Fraunces / Canela** — Bonitas, mas variable font limitado
- **Space Grotesk + Inter** — Ainda "tech/SaaS"

---

## ADR-009: Paleta Orgânica / Alta Moda

**Data:** 2026-12-06  
**Status:** ⛔ Substituída pela ADR-016 (identidade da marca)

### Contexto
Proibido: `#000000` + `#0b0b0f` + neon purple/blue (SaaS clichê).

### Decisão
**Light Mode (Base):**
| Token | Hex | Uso |
|-------|-----|-----|
| `--bg` | `#FAF8F5` | Background principal (off-white quente) |
| `--bg-elevated` | `#FFFFFF` | Cards, modais |
| `--fg` | `#1C1A18` | Texto principal (quase preto, marrom) |
| `--fg-muted` | `#6B6560` | Texto secundário |
| `--accent` | `#C47A4A` | Terracota — Primary actions |
| `--accent-hover` | `#B06A3D` | Hover |
| `--success` | `#6B8E5C` | Verde-oliva |
| `--warning` | `#D4A54A` | Âmbar suave |
| `--error` | `#C05A4A` | Terracota escuro |
| `--border` | `#E8E2DC` | Divisores |
| `--border-strong` | `#D4CBC0` | Focus rings |

**Dark Mode:**
| Token | Hex |
|-------|-----|
| `--bg` | `#1A1816` |
| `--bg-elevated` | `#23201D` |
| `--fg` | `#F0EDE8` |
| `--fg-muted` | `#9A938A` |
| `--accent` | `#D49A6A` |
| `--success` | `#8AB86C` |
| `--border` | `#3A3530` |

### Consequências
- ✅ Sensação "revista de cinema", "caderno de anotações"
- ✅ Acessível (WCAG AA em todos os pares)
- ✅ Funciona bem com posters coloridos (não compete)
- ⚠️ Precisa testar em telas OLED (dark mode true black vs elevated)

---

## ADR-010: Animações com Motion (Framer Motion)

**Data:** 2026-12-06  
**Status:** Aceito

### Contexto
Regra: Motion obrigatório, springs calibradas, stagger, prefers-reduced-motion.

### Decisão
**Motion (motion.dev / framer-motion v11+)** — React Native via `motion/react-native` (experimental) ou `framer-motion` no Web + Reanimated 3 no Native (bridge).

### Configuração Padrão
```ts
// packages/ui/src/motion/tokens.ts
export const spring = {
  gentle: { stiffness: 180, damping: 22 },      // Modais, sheets
  standard: { stiffness: 280, damping: 24 },    // Padrão: cards, listas
  snappy: { stiffness: 400, damping: 28 },      // Botões, toggles
};

export const stagger = {
  children: 0.06,  // Lista items
  sections: 0.1,   // Seções
};

export const reducedMotion = {
  duration: 0.15,
  ease: [0.25, 0.46, 0.45, 0.94], // easeOutCubic
};
```

### Consequências
- ✅ API declarativa, type-safe
- ✅ Layout animations (`layout` prop) — FLIP automático
- ✅ Shared layout transitions (hero → detail)
- ✅ `useReducedMotion` hook built-in
- ⚠️ React Native: `framer-motion` não roda nativo — usar `react-native-reanimated` + `motify` bridge ou `motion/react-native` (alpha)

### Alternativas
- **CSS Animations + WAAPI** — Performático, mas DX ruim para gestos complexos
- **Reanimated 3 Only** — Native-first, mas duas APIs (web vs native)
- **React Spring** — Similar, mas menos manutenido

---

## ADR-011: Sistema de Critérios de Avaliação (Globais + Custom)

**Data:** 2026-12-06  
**Status:** Aceito

### Contexto
Reviews têm nota geral + critérios personalizados. Usuário pode criar globais e por título.

### Decisão
Tabela `rating_criteria` com `user_id` NULL = global. Critérios custom por review salvos no JSON `rating_criteria` da review/user_title. Média ponderada via SQL function.

### Consequências
- ✅ Flexível: usuário define "Roteiro", "Atuação", "Fotografia", "Trilha"
- ✅ Peso por critério (padrão 1.0)
- ✅ Globais aparecem como sugestão (não obrigatórios)
- ✅ Média ponderada calculada no DB (consistente)
- ⚠️ JSONB para critérios por review = query complexa para agregações

### Alternativas
- **Tabela separada `review_criteria`** — Normalizado, mais joins
- **Array de objetos em JSONB apenas** — Simples, mas sem validação/global

---

## ADR-012: Feed Social no MVP (Seguir + Feed Cronológico)

**Data:** 2026-12-06  
**Status:** Aceito

### Contexto
Requisito: "rede social lá dentro". Incluir no MVP.

### Decisão
MVP inclui: `follows` table, feed cronológico (UNION reviews + theories + activity dos seguidos), like, comment, notificações in-app. Sem algoritmo, sem "Para você", sem trending.

### Consequências
- ✅ Simples: `ORDER BY created_at DESC` + cursor pagination
- ✅ Realtime: novas reviews aparecem via Supabase Realtime
- ✅ Base para algoritmo futuro (v1.1+)
- ⚠️ Feed pode ficar vazio se não seguir ninguém → empty state "Descubra pessoas"

### Alternativas
- **Apenas perfil público + listas** — Sem rede social real
- **Algorítmico desde v1** — Complexo, cold start problem

---

## ADR-013: Export/Import JSON + Markdown (GDPR/LGPD Ready)

**Data:** 2026-12-06  
**Status:** 🟡 Parcial: a Sprint 1 entregou só a lista, no cliente (ADR-023). O ZIP completo continua planejado

### Contexto
Dados do usuário devem ser exportáveis. Edge Function `export-user-data`.

### Decisão
Export gera ZIP com:
```
/cinefolify-export-YYYY-MM-DD/
├── profile.json
├── lists.json           # user_titles
├── reviews/
│   ├── index.json       # metadata
│   └── *.md             # cada review como markdown
├── theories/
│   ├── index.json
│   ├── *.md             # markdown theories
│   └── *.json           # canvas JSON (tldraw)
├── follows.json
├── criteria.json        # custom criteria
└── README.md            # instruções de import
```

Import: Edge Function valida + insere (upsert por ID).

### Consequências
- ✅ Portabilidade real (Obsidian, Notion, custom)
- ✅ Compliance LGPD/GDPR (Art. 20)
- ✅ Backup pessoal
- ⚠️ Import de canvas JSON precisa versão compatível Tldraw

---

## ADR-014: CI/CD com GitHub Actions + Netlify (Web) + GitHub Releases (Desktop)

**Data:** 2026-12-06  
**Status:** 🟡 Revista na ADR-024 (o pipeline original nunca rodou)

### Decisão
- **Web/PWA:** Netlify (preview de PRs, deploy produção)
- **Mobile:** Expo Application Services (EAS Build) → TestFlight / Play Console
- **Desktop:** GitHub Actions (Windows + macOS runners) → GitHub Releases (assets assinados)
- **Supabase:** Migrações via CLI em pipeline + `supabase db push` manual para prod

---

## ADR-015: Colisão de IDs filme/série em `titles`

**Data:** 2026-12-11 · **Status:** ✅ Decidido (opção 2), migration `20261211130000_titles_internal_id.sql` pendente de push

### Problema
`titles.id` é o id do TMDB, mas o TMDB numera filmes e séries separadamente: o filme 1399 e a série 1399 são obras diferentes. Com a PK só em `id`, o segundo a entrar sobrescreveria o primeiro.

### Mitigação atual
A RPC `upsert_title` (migration `20261211120000`) não sobrescreve um registro de tipo diferente. O título que colide renderiza com dados do TMDB, mas **não entra no cache**, então não dá para adicioná-lo à lista nem escrever review sobre ele.

### Opções para resolver
1. **PK composta `(type, id)`** e `title_type` em `user_titles`, `reviews` e `theories`. É o correto, mas mexe em todas as FKs.
2. **id interno** (`uuid` ou `bigserial`) + coluna `tmdb_id` com `UNIQUE(type, tmdb_id)`. Também mexe nas FKs, mas desacopla do TMDB.
3. **Codificar no id** (ex.: série = id negativo). É rápido, mas gambiarra.

Recomendação: **opção 2**, enquanto o banco ainda está praticamente vazio.

### Decisão
Kauan escolheu a **opção 2**. `titles.id` virou id interno (sequence a partir de 100.000.000) e `tmdb_id` ganhou `UNIQUE(type, tmdb_id)`. As FKs não mudaram: registros antigos mantêm o id e recebem `tmdb_id = id`. A rota do app continua `/title/movie-123` (id do TMDB). A tela resolve o id interno e usa ele para listas, reviews e teorias.

---

## ADR-016: Identidade da marca (fontes e paleta)

**Data:** 2026-12-15 · **Status:** ✅ Aceito (substitui 008 e 009)

### Decisão
- **Títulos:** Comfortaa 700. **Corpo e interface:** Poppins (400/500/600/700). Nunca uma fonte só.
- **Paleta:** Atomic Tangerine `#F4743B`, Ivory `#F9FBF2`, Pacific Blue `#58A4B0`, Charcoal Blue `#373F51`, Carbon `#1B1B1E`.
- **Laranja só como preenchimento.** Texto sobre laranja é Carbon (6:1). Laranja em texto/link sobre fundo claro usa `#CA460B` (4.6:1, token `accent-text`).
- Tokens em `packages/ui/src/tokens` (claro e escuro), usados pelo NativeWind (mobile) e pelo Tailwind (desktop).

### Consequências
- ✅ Visual próprio, alinhado ao mascote e ao logotipo
- ⚠️ No nativo, o `Text` do `@cinefolify/ui` define a família pela classe de peso (`font-semibold` etc.). Classes como `font-body-semibold` não funcionam lá.

---

## ADR-017: Arquivos por plataforma com a condição `react-native`

**Data:** 2026-12-15 · **Status:** ✅ Aceito

### Contexto
O cliente do Supabase e o login precisam de código diferente no app (AsyncStorage, deep link, navegador do sistema para o Google) e no desktop/web (localStorage, `window.location`).

### Decisão
`packages/api` e `packages/ui` exportam pares de arquivos via `exports` do package.json: `{ "react-native": "./x.native.ts", "default": "./x.ts" }`. O Metro (mobile) escolhe o nativo; o Vite (desktop) o padrão. Os dois lados têm a mesma assinatura.

### Consequências
- ✅ Telas e hooks iguais nos dois apps, sem `Platform.OS` espalhado
- ⚠️ Mudou um lado, muda o outro (a assinatura é o contrato)

---

## ADR-018: Markdown próprio (árvore, não HTML)

**Data:** 2026-12-15 · **Status:** ✅ Aceito

### Contexto
Reviews e teorias são em markdown e aparecem no app (React Native) e no desktop. `react-markdown` não roda no RN e bibliotecas que geram HTML abrem espaço para XSS.

### Decisão
Parser pequeno em `packages/core/src/utils/markdown.ts` que gera uma árvore (`MdBlock`/`MdInline`). Cada plataforma desenha com os próprios componentes. Subconjunto: títulos 1–3, negrito, itálico, riscado, código, citação, listas, linha, links (só http/https/mailto) e `||spoiler||`, que fica escondido até um toque.

### Consequências
- ✅ Mesmo resultado nos dois apps, sem `innerHTML`, coberto por testes
- ⚠️ Não é CommonMark completo (tabelas, imagens e HTML ficam de fora de propósito)

---

## ADR-019: tldraw 3.15.6 no desktop

**Data:** 2026-12-15 · **Status:** 🟡 Aceito, licença pendente com o Kauan

### Contexto
O tldraw 3.x e o 5.x usam a "tldraw license". Sem chave, a 3.x mostra a marca d'água "made with tldraw" (e faz uma chamada de rastreio em produção); a 5.x trata produção sem licença de forma mais restrita.

### Decisão
Usar a **3.15.6** (aceita React 18.2 ou 19), carregada sob demanda só na tela da teoria em quadro.

### Pendente
Decidir entre manter a marca d'água (uso pessoal/gratuito), pedir a licença de hobby ou comprar a comercial antes de publicar.

---

## ADR-020: Quadro (canvas) só no desktop

**Data:** 2026-12-15 · **Status:** ✅ Aceito

### Decisão
O tldraw não roda no React Native. No app, teorias em quadro mostram o texto das formas (`extractCanvasText`, que lê o snapshot do tldraw) com o aviso "abra no desktop". No app dá para criar teoria em texto e editar nome, notas e visibilidade de qualquer teoria sem tocar no quadro.

---

## ADR-021: Migration da Sprint 1 (`20261215120000_sprint1.sql`)

**Data:** 2026-12-15 · **Status:** ✅ Escrita e validada localmente (PGlite, 33 checagens); falta aplicar no projeto

### Decisão
- Teorias ganham `visibility` (igual às reviews: público, seguidores, só eu), contadores e `edited_at`; sai `is_private`.
- Curtidas: um índice único por alvo (review, teoria, comentário). Contadores mantidos por trigger (`SECURITY DEFINER`).
- Comentários seguem a visibilidade do conteúdo; o dono do conteúdo pode apagar comentários (moderação).
- Profiles: `favorite_genres`, `onboarded_at`, username minúsculo e único (sem diferenciar maiúsculas) e cadastro que cria username válido também pelo Google.
- Bucket `avatars` público, gravação só na pasta do próprio usuário.
- `get_feed(p_user_id, p_limit, p_before, p_scope)`: reviews + teorias, cursor por data e escopo "quem eu sigo" ou "todo mundo".
- `titles.popularity` vira `NUMERIC(12,3)` (o TMDB passa de 9999) e ganha `runtime`.

### Consequências
- ⚠️ O app novo depende dela: sem aplicar, o feed cai na versão antiga e as telas novas de teoria falham.

---

## ADR-022: Proxy do TMDB em Edge Function

**Data:** 2026-12-15 · **Status:** ✅ Código pronto; falta deploy

### Decisão
`supabase/functions/tmdb` recebe `?path=` (mesmo contrato do client), aceita só caminhos de leitura conhecidos, cacheia em memória e na tabela `tmdb_cache` (6 h para buscas e listas, 24 h para detalhes, 7 dias para gêneros) e limita 120 requisições por minuto por IP. Com `EXPO_PUBLIC_TMDB_PROXY_URL` definido, os apps usam o proxy e a chave do TMDB sai do app. `tmdb-sync` (só com o segredo `TMDB_SYNC_SECRET`, guardado no Vault para o cron) atualiza títulos com mais de 7 dias.

As duas funções rodam com `verify_jwt = false`: as chaves novas do Supabase (`sb_publishable_`/`sb_secret_`) não são JWT e o gateway recusaria todas as chamadas. A autorização fica dentro de cada função, nunca lendo o papel de um JWT sem verificar a assinatura.

---

## ADR-023: Exportar e importar a lista em JSON (no cliente)

**Data:** 2026-12-15 · **Status:** ✅ Aceito

### Decisão
Arquivo `cinefolify-lista-AAAA-MM-DD.json` com versão, títulos por `(type, tmdb_id)`, status, nota, critérios, notas privadas, progresso e datas. A importação valida com zod, resolve cada título (cache ou TMDB), pergunta o que fazer quando o título já está na lista (manter o meu ou usar o do arquivo) e roda 4 por vez com progresso. Sem Edge Function: o RLS já garante que cada um só escreve na própria lista.

---

## ADR-024: CI enxuto que roda de verdade

**Data:** 2026-12-15 · **Status:** 🟡 Commit no branch local `ci/verificacao-real` (o push exige o escopo `workflow` no `gh`)

### Decisão
Um job no Ubuntu, em push e PR para `master`: instalar com lockfile congelado, typecheck de todos os pacotes, testes do core, build web do desktop e bundle Android do mobile. Lint (falta config de ESLint), Prettier, build do Tauri por sistema e deploys voltam quando existirem.

---

## ADR-025: Proteção de spoiler pelo progresso

**Data:** 2026-12-17 · **Status:** 🟡 Código pronto; falta aplicar a migration `20261217120000_theory_spoiler_scope.sql`

### Contexto
Uma teoria sobre o T2E5 aparecia inteira, com nome e texto, para quem estava no T1E8. Só as reviews tinham aviso, e dependia de o autor marcar.

### Decisão
Quem escreve a teoria diz até onde ela vai (`theories.season_number` e `episode_number`). O app compara com `user_titles.progress` e, se a pessoa não chegou lá, cobre nome, texto, quadro e comentários e esconde compartilhar/exportar. "Mostrar mesmo assim" vale até fechar o app. A regra fica em `checkSpoiler` (core, com testes) e é a mesma no site, no Windows e no celular.

- Sem episódio informado (padrão e teorias antigas): só abre para quem terminou a série.
- Filme: abre quando está como assistido.
- Review com temporada/episódio segue a mesma regra; as outras continuam só com o aviso do autor.
- Progresso = episódio mais avançado marcado. Lista que não carregou = coberto.

### Consequências
- É proteção na tela, não segurança: o texto chega ao app, e versões antigas instaladas continuam mostrando tudo.
- A migration precisa ser aplicada **antes** de publicar o app, porque as listas de teorias leem as colunas novas.

---

## Índice Rápido

| ADR | Tópico | Status |
|-----|--------|--------|
| 001 | Monorepo pnpm | ✅ |
| 002 | Expo Router v3 | ✅ |
| 003 | Supabase BaaS | ✅ |
| 004 | TanStack Query + Realtime | ✅ |
| 005 | TMDB API | ✅ |
| 006 | Tldraw Canvas | ✅ |
| 007 | Tauri v2 Desktop | ✅ |
| 008 | Tipografia Syne + DM Sans | ⛔ (→ 016) |
| 009 | Paleta Orgânica | ⛔ (→ 016) |
| 010 | Motion Animações | ✅ |
| 011 | Critérios Globais + Custom | ✅ |
| 012 | Feed Social MVP | ✅ |
| 013 | Export/Import GDPR | 🟡 (lista: 023) |
| 014 | CI/CD Pipeline | 🟡 (→ 024) |
| 015 | id interno + tmdb_id em titles | ✅ |
| 016 | Identidade da marca (Comfortaa + Poppins, paleta) | ✅ |
| 017 | Arquivos por plataforma (`react-native`) | ✅ |
| 018 | Markdown próprio em árvore | ✅ |
| 019 | tldraw 3.15.6 | 🟡 licença |
| 020 | Quadro só no desktop | ✅ |
| 021 | Migration Sprint 1 | 🟡 aplicar |
| 022 | Proxy TMDB (Edge Function) | 🟡 deploy |
| 023 | Export/Import da lista (JSON) | ✅ |
| 024 | CI enxuto | 🟡 push |
| 025 | Proteção de spoiler pelo progresso | 🟡 aplicar migration |

---

> **Próximo:** aplicar a migration 021, publicar as Edge Functions (022), decidir a licença do tldraw (019) e subir o CI (024).