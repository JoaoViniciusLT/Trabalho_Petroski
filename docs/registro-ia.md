# Registro de uso de IA

Uma linha por uso de IA no projeto (Copilot, Claude ou outra). O que importa é a **decisão do grupo**: o que foi aceito, corrigido ou rejeitado, e por quê. O agente propõe; o grupo decide e responde.

**Como preencher:** quem usou a IA acrescenta a linha no mesmo PR da tarefa. "Consumo" é o valor aproximado do painel de uso do Copilot (em créditos); para ferramentas fora do Copilot, escreva "0 créditos Copilot" e o nome da ferramenta.

| Data | Quem usou | Ferramenta | Tarefa | O que foi pedido | Resultado | Por quê | Consumo |
|---|---|---|---|---|---|---|---|
| 18/11/2026 | João Vitor | Claude | Conferência da entrega parcial | Comparar o repositório com o roteiro B02P01 e listar o que faltava | Aceito | Apontou entregáveis faltando e o README salvo em UTF-16 (acentos quebrados); conferimos no GitHub e estava certo. | 0 créditos Copilot |
| 18/11/2026 | João Vitor | Claude | E1, E2, E3, E4, E5, E8, E9 | Rascunhar README, índice, requisitos, mini-spec, backlog e convenção | Aceito com correções | O grupo revisou antes de enviar. Os papéis da equipe eram sugestão e foram confirmados pelo grupo; o nome do sistema foi definido pelo grupo como UIMarmita. | 0 créditos Copilot |
| 19/11/2026 | João Vitor | Claude | E6, revisão do PR #3 (ADR-001) | Revisar o ADR e o diagrama escritos pelo João Vinicius | Parte aceita, parte rejeitada | **Aceito:** trocar o padrão Repository (fora da lista da disciplina) por Facade, citar a desvantagem do livro (p. 157) e corrigir links. **Rejeitado:** a sugestão de renomear o sistema para "Marmita"; o grupo manteve UIMarmita. | 0 créditos Copilot |
| 19/11/2026 | João Vitor | Claude | E10, agentes | Rascunhar as instruções do Copilot e os agentes implementador e revisor | Aceito com correções | Ajustado ao ADR-001 aprovado (Facade, tabelas no singular, camada de apresentação). O arquivo de instruções foi movido para `.github/` porque o Copilot não o lê dentro de `agents/`. | 0 créditos Copilot |
| 20/11/2026 | João Vitor | Claude | E7, plano de teste | Rascunhar o plano de teste e a tabela história × critérios | Aceito com revisão | Critérios conferidos com os requisitos; cronograma e responsáveis definidos pelo grupo. | 0 créditos Copilot |
| 02/12/2026 | João Vitor | Claude | Planejamento da entrega final | Comparar o repositório com a rubrica e o exercício B02E05 e dividir as tarefas | Aceito | Mostrou que faltavam código, testes, CI e os documentos da mudança; a divisão de tarefas foi combinada no grupo. | 0 créditos Copilot |
