# Cinefolify

Aplicativo para organizar filmes e séries, escrever reviews e registrar teorias. A proposta é juntar a organização do Letterboxd, as anotações do Obsidian e a comunidade do Reddit.

> **Em desenvolvimento.** O app mobile/web é a parte mais avançada. O desktop ainda tem telas provisórias.

## Situação

**Já tem código**

- Cadastro e login
- Busca de filmes e séries pelo TMDB
- Listas pessoais e progresso por episódio e temporada
- Reviews do título ou de um episódio, com nota, aviso de spoiler e visibilidade
- Teorias em Markdown
- Perfil do usuário

**Planejado**

- Critérios de avaliação personalizados
- Canvas infinito para teorias
- Curtidas, comentários e notificações
- Importação e exportação de dados
- App desktop completo

O detalhamento fica no [TODO.md](TODO.md).

## Tecnologias

| Parte | Tecnologia |
| --- | --- |
| Mobile e web | Expo, Expo Router, React Native e NativeWind |
| Desktop | Tauri 2, React e Vite |
| Banco e login | Supabase (PostgreSQL) |
| Dados de filmes | API do TMDB |
| Monorepo | pnpm workspaces e TypeScript |

## Estrutura

```
├── apps/
│   ├── mobile/      App iOS, Android e web
│   └── desktop/     App desktop
├── packages/
│   ├── api/         Clientes do Supabase e do TMDB
│   ├── core/        Tipos, hooks e utilitários
│   ├── ui/          Componentes e identidade visual
│   └── config/      Configurações compartilhadas
└── supabase/        Migrations do banco
```

## Como rodar

Requisitos: Node.js 20+, pnpm 9+, um projeto no Supabase e uma chave do TMDB. O desktop também exige Rust.

```bash
git clone https://github.com/Teodoro11Kauan/cinefolify.git
cd cinefolify
pnpm install
cp apps/mobile/.env.example apps/mobile/.env
```

Preencha o `.env`, aplique as migrations com `pnpm db:push` e inicie:

```bash
pnpm dev:mobile     # mobile e web
pnpm dev:desktop    # desktop
```

## Documentação

- [Arquitetura](ARCHITECTURE.md)
- [Decisões técnicas](DECISIONS.md)
- [Tarefas e planejamento](TODO.md)

## Licença

MIT. Veja [LICENSE](LICENSE).

## Autor

Desenvolvido por [Kauan Teodoro Lucio](https://github.com/Teodoro11Kauan).
