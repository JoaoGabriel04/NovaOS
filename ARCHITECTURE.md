# NovaOS — Arquitetura (Fase 1)

NovaOS é um simulador de ambiente desktop original inspirado na experiência do Windows 11. Nenhum código, asset, ícone, fonte ou marca da Microsoft é utilizado: todos os materiais visuais (acrylic, mica), animações e ícones (Lucide) são implementações originais.

## Visão geral do monorepo

O projeto é um monorepo pnpm + TurboRepo. Os pacotes em `packages/` são consumidos como TypeScript puro (sem build intermediário) via `transpilePackages` no Next e resolução direta no Nest, o que elimina uma etapa de compilação inteira durante o desenvolvimento e mantém o hot reload instantâneo em toda a árvore.

`apps/client` é o shell visual em Next.js 15 + React 19: desktop, window manager, taskbar, start menu e todos os aplicativos. `apps/server` é a API NestJS na porta 7000, dona de toda a persistência (SQLite via Prisma) e da autenticação local (JWT + argon2). `apps/desktop` é o runtime Electron, que em dev garante que client e server estejam de pé (subindo-os se necessário) e em produção serve o export estático do Next e o bundle do Nest. `packages/types` é a camada de contrato compartilhada entre os três — a mesma definição de `WindowState`, `FsNode` e `PublicUser` circula do banco até o pixel.

## Decisões arquiteturais centrais

**Window manager como única fonte de verdade.** Todo o estado de janelas vive em uma store Zustand (`core/window-manager/store.ts`): um `Map` de janelas mais um array `order` que representa a pilha z (último = topo). Foco, Alt+Tab, taskbar e z-index derivam todos desse array, então existe exatamente um lugar onde empilhamento é decidido — nada de contadores de z-index espalhados. Minimizar/maximizar preservam `restoreBounds`, tornando o restore sempre sem perdas.

**Drag/resize com pointer events crus + requestAnimationFrame.** Bibliotecas de drag genéricas não resolvem os três problemas específicos de um WM: hit-test de snap contra o ponteiro (não contra a janela), "rasgar" uma janela maximizada mantendo o ponto de pega proporcional, e escrever bounds a 60fps sem re-montar componentes. `use-window-interactions.ts` usa pointer capture e agrupa escritas por frame com rAF. Como cada `<Window>` assina apenas a própria fatia da store (seletor + `memo`), um arrasto re-renderiza exatamente um componente por frame — nunca o desktop inteiro.

**Snap Layouts como função pura.** `snap.ts` separa a geometria (região → bounds) da detecção (posição do ponteiro → região). Isso torna o Snap Assist testável em unidade sem DOM e reutilizável pelo preview overlay e pelos atalhos Win+Setas na próxima fase.

**Apps são chunks lazy.** O `app-loader.tsx` mapeia cada `appId` para um `import()` dinâmico, então cada aplicativo (Calculadora, Paint, Terminal…) vira um chunk próprio carregado só no primeiro launch — code splitting de graça e um caminho de extensão trivial: registrar no `APP_REGISTRY` (@novaos/shared) + adicionar um loader.

**Materiais como design tokens.** `packages/ui/src/tokens.css` define acrylic (blur translúcido para superfícies transientes) e mica (base tingida para fundos de app) como classes + variáveis CSS, com temas light/dark trocados por classe no `<html>`. Trocar accent color ou wallpaper vira uma escrita de variável CSS — atualização instantânea em todo o shell, como o prompt exige.

**Vocabulário de movimento centralizado.** `packages/animations` define os springs (window, snap, flyout, micro, elastic) e variants usados por todas as superfícies. Um único sistema físico faz o shell inteiro parecer coeso, e `prefers-reduced-motion` zera durações globalmente.

**Backend: Clean Architecture pragmática.** Controllers validam (class-validator com whitelist), services contêm regra de negócio, `PrismaService` é o repositório injetado. Toda operação do VFS é escopada por `ownerId` extraído do JWT — um usuário nunca alcança a árvore de outro perfil. A criação de conta no OOBE roda em uma transação única (usuário + hash argon2 + pastas conhecidas + flag de OOBE), então um crash no meio do boot nunca deixa um perfil pela metade. A lixeira é soft delete com `trashedFromId`, o que faz o "Restaurar" funcionar mesmo após mover pastas.

**Electron com postura de segurança correta.** `contextIsolation` ligado, `nodeIntegration` desligado, sandbox ligado. O renderer só alcança o mundo nativo pela bridge tipada do preload (`NovaBridge` em @novaos/types) — minimizar/fechar o shell e as ações de energia simuladas passam por canais IPC nomeados.

## Sequência de boot (fases seguintes)

`app/page.tsx` é o roteador de boot: OOBE incompleto → wizard; sem sessão → lock screen → login; autenticado → `<Desktop />`. O desktop renderiza em camadas independentes (wallpaper → ícones → WindowLayer → chrome do shell → overlays), cada uma uma subárvore React isolada para que re-renders nunca cruzem camadas.

## Roteiro de módulos

1. ✅ Fase 1 — monorepo, configs, schema, window manager, motor de renderização
2. Shell chrome — Taskbar, Start Menu, System Tray, Quick Settings, Notification Center
3. OOBE completo + Lock Screen/Login
4. File Explorer + VFS completo (copy/paste, conteúdo, storage usage, WebSocket sync)
5. Settings app (personalização viva: wallpaper/avatar/tema/accent)
6. Apps: Notepad, Calculator, Terminal, Paint, Photos, Clock, Task Manager
7. Busca global, Alt+Tab overlay, virtual desktops UI, widgets
8. Empacotamento Electron (electron-builder) + testes Playwright
