# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versões seguem [SemVer](https://semver.org/lang/pt-BR/).

## [1.0.0] — 2026-12-16

Primeira versão pública: site, app do Windows e APK do Android.

### Conta
- Criar conta com email e senha, confirmar email, recuperar e trocar senha
- Onboarding: foto, nome de usuário, bio e gêneros favoritos
- Excluir conta, com tudo o que é seu, direto nos Ajustes
- Política de privacidade (LGPD) e termos de uso

### Filmes e séries
- Busca com recentes e "em alta na semana", dados do TMDB
- Página do título com sinopse, elenco, temporadas e episódios
- Marcar episódios, temporada inteira ou "vi o próximo"

### Sua lista
- Status (quero ver, assistindo, assistido), nota única ou por critérios com peso, notas privadas
- Filtros, ordenação e estatísticas (tempo assistido, gêneros favoritos)
- Exportar e importar em JSON

### Reviews e teorias
- Reviews do título ou de um episódio, com markdown, prévia, rascunho automático e `||spoiler||`
- Teorias em texto; no desktop, também em quadro (tldraw) com exportação PNG/SVG/JSON/Markdown
- Visibilidade: todo mundo, seguidores ou só eu
- Curtidas, comentários e compartilhar

### Social
- Perfil público, seguir e deixar de seguir, seguidores e seguindo
- Feed de quem você segue ou de todo mundo, com rolagem infinita

### Por dentro
- Supabase com RLS em todas as tabelas, contadores por trigger e feed paginado por cursor
- Mobile (Expo) e desktop (Tauri) compartilhando core, API e design system
