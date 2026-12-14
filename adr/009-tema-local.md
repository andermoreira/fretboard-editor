# ADR 009 — Preferência local de tema

**Status** — Aceita em 14/12/2026 por autorização explícita na sessão.

## Decisão

O editor acompanha a preferência de cor do sistema até a pessoa escolher o tema no cabeçalho.
Nesse momento, grava apenas `light` ou `dark` em `localStorage` sob a chave `fretboard.theme`.
Valores desconhecidos são ignorados. Se a leitura falhar, vale o tema do sistema. Se a gravação
falhar, a escolha continua válida na aba até recarregar e o editor informa a limitação.

A exceção à regra de persistência da [ADR 008](008-budget-estudos.md) abrange somente o tema.
Diagramas, histórico e demais controles permanecem em memória. O teto de 96 KiB, a execução
offline e a política de segurança de conteúdo continuam em vigor.

## Consequências

A preferência é local ao navegador e à origem. Limpar os dados do site restaura a escolha
automática. A aparência escura usa estilos de tela para preservar as cores de impressão e
exportação. O tema fica fora do JSON e do histórico de edição.
