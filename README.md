# NovaOS

Simulador de sistema operacional desktop original, inspirado na experiência do Windows 11. Implementação 100% original — nenhum asset ou código proprietário da Microsoft.

## Requisitos

- Node.js >= 20
- pnpm >= 9

## Primeiros passos

```bash
pnpm install
cp packages/database/.env.example packages/database/.env
cp apps/server/.env.example apps/server/.env
pnpm db:generate
pnpm db:migrate      # cria o SQLite local
pnpm db:seed

# Modo web (client + server):
pnpm dev:web
# -> http://localhost:3000 (shell) | http://localhost:7000/api (API)

# Modo desktop (Electron sobe tudo):
pnpm --filter @novaos/desktop dev
```

## Estrutura

```
apps/
  client/    Next.js 15 — shell visual, window manager, apps
  server/    NestJS — API local, auth JWT, VFS em SQLite
  desktop/   Electron — runtime desktop
packages/
  types/     Contratos de domínio compartilhados
  shared/    Constantes + registro de aplicativos
  database/  Prisma schema + client
  ui/        Design tokens (acrylic/mica) + primitivas
  animations/ Vocabulário de springs/variants (Framer Motion)
  hooks/     Hooks reutilizáveis (atalhos globais, relógio…)
  utils/     cn, ids, formatação
```

Veja `ARCHITECTURE.md` para as decisões de arquitetura e o roteiro de fases.
