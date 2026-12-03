# Plano de teste do UIMarmita

Plano de uma página (Sommerville, 2019, p. 207): o que testar, em que níveis, qual item segue TDD, como registrar os resultados e quando testar.

## 1. O que será testado

- **Regras de negócio** da camada de serviço: validação dos campos (RNF-01) e cálculo da proteína total (RF-04, RNF-04).
- **CRUD de alimentos e marmitas** (RF-01, RF-02) e **itens da marmita** (RF-03), incluindo a recusa de excluir alimento em uso (RF-05).
- **Persistência** no SQLite com chaves estrangeiras (RNF-02).
- **Desempenho** da listagem de marmitas (RNF-03).
- **Histórico de alterações** (mudança surpresa): registro de quem, quando e o que mudou em criação, edição e exclusão, consulta e desempenho (RF-06, RF-07, RNF-07).
- **Usabilidade** da tela de montar marmita (RNF-05), de forma manual.

Fora do plano: login, calorias e outros nutrientes, pois estão fora do escopo.

## 2. Níveis de teste

| Nível | O que cobre | Ferramenta | Automatizado |
|---|---|---|---|
| Unidade | Cálculo da proteína (`calcularProteina`) e transação do histórico com serviço falso | Jest (`tests/proteina.test.js`, `tests/historico.test.js`) | Sim |
| Componentes | Banco SQLite em memória: tabelas e chaves estrangeiras; persistência em arquivo (RNF-02) | Jest (`tests/base.test.js`, `tests/alimentos.test.js`) | Sim |
| Sistema | Rotas HTTP de ponta a ponta (status 200/400/404/409, JSON) e tempo de resposta (RNF-03, RNF-07) | Jest + Supertest | Sim |
| Aceitação | Critérios das histórias conferidos pelo PO na tela; teste de usabilidade (RNF-05) | Manual, roteiro abaixo | Não |

Todos os testes automatizados rodam no CI (GitHub Actions) com `npm test` em todo Pull Request. A cobertura da camada de serviço deve ser ≥ 70% (RNF-06).

## 3. Item do backlog com teste escrito antes do código (TDD)

**Item 5 do backlog, H-07: ver a proteína total da marmita.** O cálculo tem entrada e saída bem definidas, então é o melhor candidato a TDD (Sommerville, 2019, p. 219):

1. Escrever os testes de `MarmitaService.calcularProteina` com os casos da seção 5 (49,0 g; marmita vazia = 0,0 g; arredondamento).
2. Rodar `npm test` e **confirmar que falham**, guardando a saída no PR.
3. Implementar o mínimo para passar, refatorar e rodar tudo de novo.

**Pior candidato a TDD:** o item 9 (README de execução) e o RNF-05 (usabilidade), porque não têm saída que um teste automatizado consiga verificar. Eles são conferidos manualmente.

## 4. Registro dos resultados

- **Automatizados:** cada execução fica no log do GitHub Actions do PR (aba **Actions**), com o resumo de cobertura. A tabela abaixo liga cada requisito ao arquivo de teste.
- **Manuais e de aceitação:** registrados na segunda tabela, uma linha por critério, pelo PO (Matheus) ou pela Samanta.

**Rastreio requisito → teste automatizado**

| Requisito | Arquivo de teste (`describe`) |
|---|---|
| RF-01, RNF-01, RNF-02 | `tests/alimentos.test.js` (H-01 a H-04) |
| RF-02, RF-03 | `tests/marmitas.test.js` (H-05, H-06, H-08, H-10) |
| RF-04, RNF-04 | `tests/proteina.test.js` (H-07, 10 casos conferidos à mão) e `tests/marmitas.test.js` |
| RF-05 | `tests/alimentos.test.js` (H-04 / RF-05) |
| RNF-03 | `tests/marmitas.test.js` (RNF-03) |
| RF-06, RF-07, RNF-07 | `tests/historico.test.js` |
| RNF-06 | cobertura dos serviços no CI (`npm test -- --coverage`, mínimo 70%) |
| RNF-05 | somente aceitação manual (tabela abaixo) |

**Resultado da execução em 03/12/2026:** 70 testes passando, 0 falhando; cobertura de linhas dos serviços acima de 95%.

*Aceitação manual*

| Data | História | Critério / requisito testado | Resultado esperado | Resultado obtido | Aprovado? | Quem testou |
|---|---|---|---|---|---|---|
| 03/12/2026 | H-06 | Montar "Almoço segunda" com 150 g de Frango e 100 g de Arroz na tela | Proteína total 49,0 g | A marmita mostrou 49,0 g de proteína total.Antes, com valores pesquisados (Frango 33 e Arroz 4,6), mostrou 54,1 g, que confere com a conta à mão; ao editar os alimentos, o total mudou sozinho | Sim | Matheus |
| 03/12/2026 | RF-06/RF-07 | Criar, editar e excluir um alimento na tela e abrir o histórico | 3 registros com o nome digitado e o que mudou | 3 registros (criar, editar e excluir) com "Matheus", data e hora; a edição mostrou "proteina_100g: 13 → 12" | Sim | Matheus |
| 03/12/2026 | RNF-05 | Pessoa que nunca usou monta uma marmita com 3 alimentos | Até 2 minutos, sem rolagem horizontal em 1366×768 | Montou "Almoço terça" com Frango, Arroz e Feijão em 1 min 30 s; sem rolagem horizontal em 1366×768; teve dúvida em escolher o alimento e quantidade em gramass | Sim | ANA (acompanhado pelo Matheus) |

## 5. Critérios de aceitação das 3 histórias mais prioritárias

Escritos pelo grupo, não pelo agente. "Auto" = automatizável (Jest no CI). Ordem do backlog: H-01, H-05 e H-06.

| História | # | Critério de aceitação | Tipo | Auto |
|---|---|---|---|---|
| **H-01** Cadastrar alimento (RF-01, RNF-01) | 1 | Cadastrar "Frango", categoria "Carne", 31 g/100 g faz o alimento aparecer na listagem com esses três dados. | Funcional | Sim |
| | 2 | Nome vazio, proteína negativa ou acima de 100 são recusados com HTTP 400 e mensagem que diz o campo errado, e nada é gravado no banco. | **Não funcional** (RNF-01) | Sim |
| | 3 | Depois de reiniciar o servidor, o alimento cadastrado continua na listagem. | **Não funcional** (RNF-02) | Sim |
| **H-05** Criar marmita (RF-02, RNF-01) | 1 | Criar "Almoço segunda" com dia "segunda-feira" faz a marmita aparecer na listagem, com 0,0 g de proteína. | Funcional | Sim |
| | 2 | Dia fora dos 7 dias da semana ou nome vazio é recusado com HTTP 400 e mensagem clara. | **Não funcional** (RNF-01) | Sim |
| **H-06** Adicionar alimento à marmita (RF-03, RF-04, RNF-01) | 1 | Adicionar 150 g de Frango (31 g/100 g) e 100 g de Arroz (2,5 g/100 g) faz a marmita mostrar **49,0 g** de proteína. | Funcional | Sim |
| | 2 | Adicionar de novo um alimento que já está na marmita soma as gramas no item existente, sem criar linha duplicada. | Funcional | Sim |
| | 3 | Com 50 marmitas de 5 itens cada, a listagem com os totais responde em menos de 500 ms (média de 10 chamadas). | **Não funcional** (RNF-03) | Sim |

Os critérios vêm antes do código para evitar testes que só confirmam o que o código já faz (Liu et al., 2025, p. 11).

## 6. Cronograma previsto

| Quando | O que | Responsável |
|---|---|---|
| Sprint 1, semana 1 | CI rodando lint e testes (item 1 do backlog); testes de unidade de H-01 e H-05 | João Vinicius, Gabriel |
| Sprint 1, semana 2 | TDD de H-07 e H-06; testes de componentes com SQLite em memória | Gabriel, Samanta |
| Fim da Sprint 1 | Aceitação manual das histórias da sprint, registrada na seção 4 | Matheus (PO), Samanta |
| Sprint 2 | Testes do histórico (RF-06, RF-07, RNF-07), desempenho (RNF-03), usabilidade (RNF-05) e regressão completa antes da entrega final | João Vitor, Samanta |
