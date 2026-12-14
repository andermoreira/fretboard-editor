# ADR 008 — Orçamento para o modo de estudo

**Status** — Aceita em 13/12/2026, com aprovação explícita na sessão.

## Contexto

O HTML ocupava 77.312 dos 77.824 bytes da [ADR 007](007-budget-bytes-note-audio.md).
Restavam 512 bytes para a visualização de intervalos, a transposição por tonalidade,
a biblioteca por categoria, as formas CAGED conectadas e a tela cheia.

## Decisão

O teto passa a **98.304 bytes (96 KiB)**, medidos com `wc -c index.html`.
Esta decisão substitui apenas o teto da ADR 007. Os testes de orçamento continuam obrigatórios.

## Alternativas e consequências

Dividir o código em módulos exigiria distribuir vários arquivos. A minificação dificultaria a
revisão do código-fonte. Aceitamos um aumento máximo de 20 KiB para preservar um único arquivo
legível, sem build, rede, persistência ou dependências de execução. Uma nova ampliação exige outra ADR.
