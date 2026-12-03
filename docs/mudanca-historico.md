# Mudança surpresa: histórico de alterações

Exercício B02E05. Análise feita **antes** da implementação, seguindo a ordem do modelo de evolução: solicitação → análise de impacto → planejamento → implementação → lançamento (Sommerville, 2019, p. 235).

## A1. Solicitação de mudança

- **Texto:** "Toda criação, edição ou exclusão registra quem, quando e o que mudou, e o histórico pode ser consultado."
- **Data:** 27/11/2026 (apresentada pelo professor na aula B02A05).
- **Tipo:** **aperfeiçoamento do sistema** (Sommerville, 2019, p. 235). Não corrige um defeito nem adapta o sistema a outra plataforma: acrescenta uma funcionalidade nova pedida pelo cliente.

## A2. Análise de impacto pela rastreabilidade

Partimos de cada requisito do `specs/requisitos.md` e seguimos até os testes e arquivos que ele toca.

### Requisitos afetados

| RF/RNF | O que muda | Testes afetados | Componentes / arquivos | Novo? |
|---|---|---|---|---|
| RF-01 | Criar, editar e excluir alimento passam a gravar histórico e a exigir o cabeçalho `X-Usuario`. | `tests/alimentos.test.js` (todos os casos de escrita enviam `X-Usuario`) | `src/services/alimentoService.js`, `src/routes/alimentoRoutes.js` | não |
| RF-02 | Criar, editar e excluir marmita passam a gravar histórico. | `tests/marmitas.test.js` (H-05, H-10) | `src/services/marmitaService.js`, `src/routes/marmitaRoutes.js` | não |
| RF-03 | Adicionar, alterar e remover item passam a gravar histórico do item. | `tests/marmitas.test.js` (H-06, H-08) | `src/services/marmitaService.js`, `src/routes/marmitaRoutes.js` | não |
| RF-05 | A exclusão recusada não pode gerar registro. | `tests/historico.test.js` (operação recusada) | `src/services/alimentoService.js` | não |
| RNF-01 | Nova validação: `X-Usuario` obrigatório (até 50 caracteres). | `tests/historico.test.js` | `src/services/historicoService.js` | não |
| RNF-02 | Nova tabela `historico` no SQLite, **sem** chave estrangeira, para o registro continuar depois da exclusão. | `tests/base.test.js` (4 tabelas) | `src/db/database.js` | não |
| RNF-05 | A tela ganha o campo "Seu nome" e a seção "Histórico". | aceitação manual | `public/index.html`, `public/app.js` | não |
| RF-06 | Registrar quem, quando e o que mudou. | `tests/historico.test.js` | `src/services/historicoService.js`, `src/repositories/historicoRepository.js` | **sim** |
| RF-07 | Consultar o histórico. | `tests/historico.test.js` | `src/routes/historicoRoutes.js`, `src/services/historicoService.js` | **sim** |
| RNF-07 | Consulta do histórico em até 2 s com 1.000 registros. | `tests/historico.test.js` | `src/repositories/historicoRepository.js` (índice por entidade) | **sim** |

### O que não muda e por quê

| RF/RNF | Por que não muda |
|---|---|
| RF-04 | O cálculo da proteína só lê os itens; não cria, edita nem exclui nada. |
| RNF-03 | A listagem de marmitas não lê o histórico; o teste de desempenho continua igual. |
| RNF-04 | O arredondamento da proteína não é afetado. |
| RNF-06 | A meta de cobertura continua 70%; os testes novos do histórico entram nela. |
| Leituras (`GET`) | Consultar não altera dados, então não gera registro e não exige `X-Usuario`. |

### Métrica de rastreabilidade

Dos **11 requisitos** anteriores à mudança (RF-01 a RF-05 e RNF-01 a RNF-06), **10** foram rastreados até um teste automatizado e um arquivo de código. **1 não foi rastreado** até teste automatizado: o **RNF-05** (usabilidade), que só é verificado na aceitação manual. Rastreabilidade: **10/11 ≈ 91%** (Pressman e Maxim, 2021, Tabela 17.1).

## A3. Spec atualizada

Os novos requisitos **RF-06**, **RF-07** e **RNF-07**, com critérios de aceitação que cobrem criação, edição, exclusão e consulta, estão em [specs/requisitos.md](../specs/requisitos.md).

## A4. ADR da mudança

[docs/adr/ADR-002-historico-de-alteracoes.md](adr/ADR-002-historico-de-alteracoes.md): histórico em **ponto central** (`HistoricoService`), dentro da mesma transação de cada operação.

## A5. Estimativa e encaixe no Sprint 2

**Estimativa (em horas):**

| Tarefa | Horas |
|---|---|
| Análise de impacto, spec e ADR-002 | 2 |
| Tabela, `HistoricoRepository` e `HistoricoService` | 2 |
| Ligar o histórico nos serviços de alimento e marmita (com transação) | 2 |
| Rota `GET /historico` e testes de RF-06, RF-07 e RNF-07 | 3 |
| Tela do histórico e campo "Seu nome" | 1 |
| **Total** | **10 h** |

**Efeito no backlog (decidido pelo Product Owner, Matheus):**

- **Entra** no Sprint 2, com prioridade máxima: o histórico de alterações (RF-06, RF-07, RNF-07).
- **Sai / adiada:** a H-09 (visão da semana agrupada por dia), que fica para depois da entrega final. Motivo: é a história de menor valor que sobrou e tem o mesmo tamanho aproximado da mudança.
- **Continua:** H-08 e H-10, que são pequenas e reaproveitam o código do Sprint 1.

**Créditos do agente:** a análise e a spec foram escritas sem créditos. O uso de IA na implementação está registrado em [docs/registro-ia.md](registro-ia.md). O grupo reserva os créditos restantes do mês para rodar o agente revisor nos PRs finais e para correções de última hora.
