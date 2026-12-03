# ADR-002: Histórico de alterações em um ponto central

- **Status:** Aceito
- **Data:** 27/11/2026 (mudança surpresa, ver [docs/mudanca-historico.md](../mudanca-historico.md))
- **Requisitos ligados:** RF-06, RF-07 e RNF-07; reforça o RNF-01 e o RNF-02

## Contexto

O professor pediu que toda criação, edição e exclusão registre **quem**, **quando** e **o que mudou**, e que o histórico possa ser consultado. O UIMarmita já está em camadas (ADR-001): a apresentação chama os serviços (Facade), e só os repositórios acessam o SQLite. Hoje há 9 operações de escrita: criar, editar e excluir alimento; criar, editar e excluir marmita; adicionar, alterar e remover item.

Restrições:
- O sistema não tem login, então o "quem" precisa chegar na requisição (cabeçalho `X-Usuario`).
- Um registro do histórico não pode se perder nem ficar "sobrando": se a operação falhar, o registro não pode existir, e vice-versa.
- O histórico de um item excluído precisa continuar consultável.

A pergunta central: o histórico fica em um **ponto central**, que todas as operações chamam, ou **espalhado** em cada operação?

## Decisão

Criar um **ponto central**: um `HistoricoService` com um único método `registrar(...)`, que os serviços de alimento e marmita chamam em **todas** as operações de escrita, **na mesma transação** do banco da própria operação. A consulta (`GET /historico`) também passa por esse serviço.

- A gravação fica só no `HistoricoRepository`, na tabela `historico` (sem chave estrangeira, para sobreviver à exclusão do item).
- "O que mudou" é guardado como os dados **antes** e **depois**, em JSON.
- O `HistoricoService` valida o `X-Usuario` (obrigatório, até 50 caracteres) e gera a data e hora.

**RNF que pesou na decisão:** a confiabilidade do RF-06 (critérios 4 e 5: nenhuma operação sem registro e nenhum registro de operação recusada). Com um ponto central e transação, essa regra fica em um só lugar e é testada uma vez. O RNF-07 (consulta em até 2 s com 1.000 registros) é atendido por um índice por entidade na tabela.

## Alternativas consideradas

- **Espalhado em cada operação:** cada método escreveria o seu próprio INSERT no histórico. É mais direto, mas repete o mesmo código 9 vezes, e cada repetição pode esquecer o "quem" ou o "antes".
- **Gatilhos (triggers) no SQLite:** registrariam tudo automaticamente, mas o banco não sabe **quem** fez a alteração (o nome vem na requisição HTTP), e colocariam regra dentro do banco, contra o ADR-001.
- **Middleware HTTP no Express:** sabe quem fez, mas não sabe os dados **antes** da alteração, e ficaria na camada de apresentação, contra o ADR-001.

## Consequências

**Positivas**
- Um só lugar para mudar o formato do histórico ou a regra do `X-Usuario`.
- A transação garante que operação e registro andam juntos.
- Respeita o ADR-001: o histórico é regra (serviço) e SQL (repositório).

**Custo da escolha (negativas)**
- Os serviços de alimento e marmita passam a **depender** do `HistoricoService`, e toda escrita precisa de transação: mais acoplamento e um pouco mais de código em cada operação.
- O ponto central **não impede** que uma operação nova esqueça de chamá-lo. Mitigação: um teste por operação de escrita em `tests/historico.test.js`, e o item no checklist do revisor e nas instruções do agente.
- Cada escrita faz uma gravação a mais no banco, e a tabela cresce sem limite. Aceitável para o tamanho do sistema; a limpeza do histórico fica fora do escopo.
