# UIMarmita

Sistema simples para planejar as refeições da semana. O usuário cadastra os alimentos (nome, categoria e proteína por 100 g) e monta suas marmitas escolhendo os alimentos e a quantidade em gramas de cada um. O sistema calcula automaticamente a proteína total de cada marmita.

**Linguagem:** Node.js (Express + SQLite; testes com Jest; lint com ESLint).

## Tema e escopo

- **Para quem:** pessoas que preparam marmitas para a semana e querem acompanhar quanta proteína estão comendo.
- **Qual problema:** calcular à mão a proteína de cada marmita é trabalhoso e sujeito a erro; o sistema faz a conta (soma de `gramas / 100 × proteína por 100 g`).
- **O que não entra:** login e múltiplos usuários, receitas, outros nutrientes (calorias, carboidratos, gorduras) e lista de compras.

O sistema é formado por dois CRUDs (alimentos e marmitas) ligados por uma tabela de itens, em um banco de dados relacional.

## Como executar

Pré-requisito: **Node.js 20** ou mais novo (o CI usa o 22) (confira com `node -v`).

1. Instalar as dependências:

   ```bash
   npm install
   ```

2. Iniciar o servidor (o banco SQLite é criado sozinho na primeira execução):

   ```bash
   npm start
   ```

   O sistema abre em http://localhost:3000.

3. Rodar os testes e o lint (os mesmos que rodam no CI em todo Pull Request):

   ```bash
   npm test
   ```

   ```bash
   npm run lint
   ```

O sistema não tem login. Para o histórico de alterações saber **quem** fez cada mudança, as requisições de criação, edição e exclusão enviam o nome no cabeçalho `X-Usuario`. Exemplo:

```bash
curl -X POST http://localhost:3000/alimentos -H "Content-Type: application/json" -H "X-Usuario: Matheus" -d '{"nome":"Frango","categoria":"Carne","proteina_100g":31}'
```

## Funcionalidades e API

| Método e rota | O que faz | Requisito |
|---|---|---|
| `GET /alimentos`, `POST /alimentos`, `GET/PUT/DELETE /alimentos/:id` | CRUD de alimentos; recusa excluir alimento em uso | RF-01, RF-05 |
| `GET /marmitas`, `POST /marmitas`, `GET/PUT/DELETE /marmitas/:id` | CRUD de marmitas, com a proteína total | RF-02, RF-04 |
| `POST /marmitas/:id/itens`, `PUT/DELETE /marmitas/:id/itens/:itemId` | Adicionar, alterar e remover alimentos da marmita | RF-03 |
| `GET /historico?entidade=alimento&entidade_id=1` | Consultar o histórico de alterações (filtros opcionais) | RF-07 |

Toda criação, edição e exclusão exige o cabeçalho `X-Usuario` e fica no histórico (RF-06). A tela em http://localhost:3000 usa essas rotas.

## Estrutura do código (ADR-001)

```
public/            tela (apresentação)
src/routes/        rotas HTTP (apresentação)
src/services/      regras de negócio: validação, cálculo da proteína, histórico (Facade)
src/repositories/  único lugar com SQL
src/db/            conexão SQLite e criação das tabelas
tests/             testes automatizados (Jest + Supertest)
```

## Documentação

- Requisitos: [specs/requisitos.md](specs/requisitos.md) · Backlog, riscos e créditos: [specs/backlog.md](specs/backlog.md) · Mini-spec: [specs/mini-spec.md](specs/mini-spec.md)
- Arquitetura: [docs/arquitetura.md](docs/arquitetura.md) · [ADR-001](docs/adr/ADR-001-arquitetura-em-camadas.md) · [ADR-002](docs/adr/ADR-002-historico-de-alteracoes.md)
- Mudança surpresa: [docs/mudanca-historico.md](docs/mudanca-historico.md)
- Testes: [docs/plano-de-teste.md](docs/plano-de-teste.md) · Versionamento: [docs/convencao-versionamento.md](docs/convencao-versionamento.md)
- IA: [docs/registro-ia.md](docs/registro-ia.md) · [docs/relatorio-smells.md](docs/relatorio-smells.md) · Agentes: [.github/copilot-instructions.md](.github/copilot-instructions.md), [.github/agents/](.github/agents/)

## Equipe

| Nome completo | GitHub | Papel | O que cobre bem | Por que esse papel |
|---|---|---|---|---|
| João Vinicius Lameu de Oliveira | [@JoaoViniciusLT](https://github.com/JoaoViniciusLT) | Arquiteto técnico | programar | Criou o repositório e a base do projeto; toma as decisões técnicas do ADR. |
| João Vitor Pereira Kramek | [@Kramekjvp](https://github.com/Kramekjvp) | Scrum Master | programar, documentar | Organiza o quadro e as entregas, cobra prazos e remove obstáculos do grupo. |
| Matheus Henrique de Paiva Pinto | [@MatheusPaiva-ai](https://github.com/MatheusPaiva-ai) | Product Owner | negociar, documentar | Fala pelo usuário da marmita, prioriza o backlog e aceita as histórias. |
| Gabriel Barreto | [@B3rretog](https://github.com/B3rretog) | Desenvolvedor | programar, testar | Implementa as histórias e escreve os testes antes do código (TDD). |
| Samanta Barth | [@samanta-barth](https://github.com/samanta-barth) | Desenvolvedora / testes | testar, documentar | Mantém o plano de teste e confere os critérios de aceitação. |

As quatro competências (negociar, programar, testar e documentar) estão cobertas. "Negociar" tem só uma pessoa: o Scrum Master substitui o PO quando ele faltar.

## Definição de pronto

Uma tarefa só está pronta quando:

1. Os critérios de aceitação da história foram verificados e marcados na tabela do [plano de teste](docs/plano-de-teste.md).
2. Os testes automatizados (`npm test`) e o lint (`npm run lint`) passam no CI, sem erros.
3. A funcionalidade nova tem teste escrito antes do código, e esse teste falhou antes da implementação.
4. Outro integrante, que não é o autor, revisou e aprovou o Pull Request.
5. O trabalho foi integrado na `main` por Pull Request, sem quebrar o build.
6. A documentação afetada (spec, ADR ou README) foi atualizada no mesmo PR.
7. Todo uso de IA na tarefa foi registrado em `docs/registro-ia.md` (o que foi pedido, se foi aceito ou corrigido, e quem usou).

## Entrega parcial

O índice de todos os entregáveis está em [ENTREGAPARCIAL01.md](ENTREGAPARCIAL01.md).
