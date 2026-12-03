# Relatório de maus cheiros (smells)

Análise do código **gerado com IA** (ver [registro de IA](registro-ia.md)) usando os maus cheiros de Sommerville (2019, p. 254): código duplicado, métodos longos, comandos `switch`, aglomeração de dados e generalidade especulativa. Para cada um: onde aparece, se é problema e o que o grupo decidiu.

## Resumo

| # | Mau cheiro | Onde | Decisão |
|---|---|---|---|
| 1 | Código duplicado | Validação de id e de texto obrigatório copiada em `alimentoService.js`, `marmitaService.js` e `historicoService.js` | **Refatorado** (ver abaixo) |
| 2 | Generalidade especulativa | Parâmetro `agora` em `criarHistoricoService`, "para poder trocar o relógio" | **Refatorado:** removido, porque nenhum teste nem código usava |
| 3 | Método longo | `adicionarItem` em `marmitaService.js` (26 linhas) | Mantido, com justificativa |
| 4 | Aglomeração de dados | `entidade`, `entidadeId`, `acao`, `usuario`, `antes`, `depois` sempre juntos nas chamadas do histórico | Já tratado: são passados como **um objeto** para `registrar({...})` |
| 5 | Comandos `switch` | Nenhum no código | — |

## Refatoração 1: código duplicado → `src/services/validacao.js`

**Antes:** os três serviços tinham a sua própria cópia da mesma regra. Exemplo, repetido em `alimentoService.js` e `marmitaService.js`:

```js
function validarId(id) {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) {
    throw new ErroValidacao('Id inválido');
  }
  return n;
}
```

E a validação de texto obrigatório aparecia 4 vezes (nome do alimento, categoria, nome da marmita e `X-Usuario`), sempre com o mesmo formato:

```js
const nome = typeof dados.nome === 'string' ? dados.nome.trim() : '';
if (nome.length === 0 || nome.length > 100) {
  throw new ErroValidacao('Nome é obrigatório (até 100 caracteres)');
}
```

**Por que é um problema:** se a regra mudar (por exemplo, aceitar ids como texto), é preciso lembrar de mudar em 3 arquivos, e uma cópia pode ficar diferente das outras. Isso vai contra o RNF-01, que exige a mesma validação em todo o sistema.

**Depois:** as duas regras ficaram em um só lugar, `src/services/validacao.js`, com `textoObrigatorio(valor, mensagem, maximo)` e `idPositivo(valor)`. Os serviços passaram a chamar essas funções:

```js
const nome = textoObrigatorio(dados.nome, 'Nome é obrigatório (até 100 caracteres)', 100);
const categoria = textoObrigatorio(dados.categoria, 'Categoria é obrigatória (até 50 caracteres)', 50);
```

O arquivo fica na camada de serviço, então a regra do ADR-001 continua valendo. `alimentoService.js` passou de 96 para 83 linhas.

## Refatoração 2: generalidade especulativa → remoção do parâmetro `agora`

O código gerado criava `criarHistoricoService({ historicoRepository, agora = () => new Date() })`, prevendo trocar o relógio nos testes. Nenhum teste usava isso. Removemos o parâmetro e o serviço passou a usar `new Date()` direto. Se um dia um teste precisar controlar a hora, o parâmetro volta junto com esse teste.

## Testes depois das refatorações

| Momento | Resultado do `npm test` |
|---|---|
| Antes das refatorações | 70 testes passando |
| Depois das refatorações | **70 testes passando**, sem alterar nenhum teste; `validacao.js` com 100% de cobertura |

Os testes não mudaram, o que mostra que o comportamento do sistema continuou o mesmo.

## Itens mantidos, com justificativa

- **Método longo (`adicionarItem`, 26 linhas):** ele faz uma única coisa do ponto de vista do usuário (H-06), na ordem: validar, conferir o alimento, somar com o item existente ou criar, registrar no histórico. Separar em funções menores espalharia a regra de "somar gramas" sem ganho claro. Fica como candidato se a H-06 crescer.
- **Aglomeração de dados no histórico:** os 6 dados sempre andam juntos, mas já são passados como um objeto nomeado (`registrar({ entidade, entidadeId, ... })`), que é a solução do próprio cheiro. Criar uma classe para isso seria generalidade especulativa.

## Debate: duplicar é mau cheiro?

O livro lista código duplicado como mau cheiro (Sommerville, 2019, p. 254). Hassan et al. (2025, p. 18, visão) sugerem que, para agentes, clonar código pode ser viável, porque o agente regenera as cópias com facilidade. Para o grupo, no caso da **validação**, a duplicação era um problema real: é uma regra de negócio (RNF-01) que precisa ser igual em todo o sistema, e um humano revisando o PR não teria como garantir que as 4 cópias continuariam iguais.
