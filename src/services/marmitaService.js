// Camada de serviço (Facade) das marmitas: a rota chama um método daqui e o serviço
// coordena validação (RNF-01), repositórios e o cálculo da proteína (RF-04).
const { ErroValidacao, ErroNaoEncontrado } = require('./erros');

const DIAS_SEMANA = [
  'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado', 'domingo',
];
const GRAMAS_MIN = 1;
const GRAMAS_MAX = 2000;

// RF-04: soma de (gramas / 100 x proteína por 100 g). Arredonda só no final (RNF-04),
// porque somar números com casas decimais em JavaScript acumula erro.
function calcularProteina(itens) {
  const total = itens.reduce((soma, item) => soma + (item.gramas / 100) * item.proteina_100g, 0);
  return Math.round(total * 10) / 10;
}

function criarMarmitaService({
  marmitaRepository, itemMarmitaRepository, alimentoRepository, historicoService, transacao,
}) {
  function validar(dados) {
    if (!dados || typeof dados !== 'object') {
      throw new ErroValidacao('Envie os dados da marmita');
    }
    const nome = typeof dados.nome === 'string' ? dados.nome.trim() : '';
    if (nome.length === 0 || nome.length > 100) {
      throw new ErroValidacao('Nome é obrigatório (até 100 caracteres)');
    }
    if (!DIAS_SEMANA.includes(dados.dia_semana)) {
      throw new ErroValidacao(`Dia da semana deve ser um destes: ${DIAS_SEMANA.join(', ')}`);
    }
    return { nome, dia_semana: dados.dia_semana };
  }

  function validarGramas(gramas) {
    if (!Number.isInteger(gramas) || gramas < GRAMAS_MIN || gramas > GRAMAS_MAX) {
      throw new ErroValidacao(`Quantidade deve ser entre ${GRAMAS_MIN} e ${GRAMAS_MAX} g`);
    }
    return gramas;
  }

  function validarId(id) {
    const n = Number(id);
    if (!Number.isInteger(n) || n <= 0) {
      throw new ErroValidacao('Id inválido');
    }
    return n;
  }

  function buscarMarmitaOuFalhar(id) {
    const marmita = marmitaRepository.buscarPorId(validarId(id));
    if (!marmita) {
      throw new ErroNaoEncontrado('Marmita não encontrada');
    }
    return marmita;
  }

  function buscarItemOuFalhar(marmitaId, itemId) {
    const item = itemMarmitaRepository.buscarPorId(validarId(itemId));
    if (!item || item.marmita_id !== marmitaId) {
      throw new ErroNaoEncontrado('Item não encontrado nesta marmita');
    }
    return item;
  }

  function detalhar(marmita) {
    const itens = itemMarmitaRepository.listarPorMarmita(marmita.id);
    return { ...marmita, itens, proteina_total: calcularProteina(itens) };
  }

  return {
    listar() {
      const itensPorMarmita = new Map();
      for (const item of itemMarmitaRepository.listarTodos()) {
        if (!itensPorMarmita.has(item.marmita_id)) itensPorMarmita.set(item.marmita_id, []);
        itensPorMarmita.get(item.marmita_id).push(item);
      }
      return marmitaRepository.listar().map((m) => ({
        ...m,
        proteina_total: calcularProteina(itensPorMarmita.get(m.id) || []),
      }));
    },

    buscar(id) {
      return detalhar(buscarMarmitaOuFalhar(id));
    },

    // Toda escrita: valida quem fez, grava e registra no histórico na mesma transação (ADR-002).
    criar(dados, usuario) {
      const quem = historicoService.validarUsuario(usuario);
      const valido = validar(dados);
      return transacao(() => {
        const criada = marmitaRepository.inserir(valido);
        historicoService.registrar({
          entidade: 'marmita', entidadeId: criada.id, acao: 'criar', usuario: quem, depois: criada,
        });
        return detalhar(criada);
      });
    },

    editar(id, dados, usuario) {
      const quem = historicoService.validarUsuario(usuario);
      const atual = buscarMarmitaOuFalhar(id);
      const valido = validar(dados);
      return transacao(() => {
        const editada = marmitaRepository.atualizar(atual.id, valido);
        historicoService.registrar({
          entidade: 'marmita', entidadeId: atual.id, acao: 'editar', usuario: quem, antes: atual, depois: editada,
        });
        return detalhar(editada);
      });
    },

    // Os itens saem junto com a marmita; cada um também fica registrado no histórico.
    excluir(id, usuario) {
      const quem = historicoService.validarUsuario(usuario);
      const atual = buscarMarmitaOuFalhar(id);
      transacao(() => {
        for (const item of itemMarmitaRepository.listarPorMarmita(atual.id)) {
          historicoService.registrar({
            entidade: 'item_marmita', entidadeId: item.id, acao: 'excluir', usuario: quem, antes: item,
          });
        }
        marmitaRepository.excluir(atual.id);
        historicoService.registrar({
          entidade: 'marmita', entidadeId: atual.id, acao: 'excluir', usuario: quem, antes: atual,
        });
      });
    },

    // H-06: se o alimento já está na marmita, soma as gramas no item existente.
    adicionarItem(marmitaId, dados, usuario) {
      const quem = historicoService.validarUsuario(usuario);
      const marmita = buscarMarmitaOuFalhar(marmitaId);
      const alimentoId = validarId(dados && dados.alimento_id);
      const gramas = validarGramas(dados.gramas);
      if (!alimentoRepository.buscarPorId(alimentoId)) {
        throw new ErroNaoEncontrado('Alimento não encontrado');
      }
      const existente = itemMarmitaRepository.buscarPorMarmitaEAlimento(marmita.id, alimentoId);
      const novasGramas = existente ? validarGramas(existente.gramas + gramas) : gramas;
      return transacao(() => {
        if (existente) {
          const editado = itemMarmitaRepository.atualizarGramas(existente.id, novasGramas);
          historicoService.registrar({
            entidade: 'item_marmita', entidadeId: existente.id, acao: 'editar', usuario: quem,
            antes: existente, depois: editado,
          });
        } else {
          const criado = itemMarmitaRepository.inserir({ marmita_id: marmita.id, alimento_id: alimentoId, gramas });
          historicoService.registrar({
            entidade: 'item_marmita', entidadeId: criado.id, acao: 'criar', usuario: quem, depois: criado,
          });
        }
        return detalhar(marmita);
      });
    },

    alterarItem(marmitaId, itemId, dados, usuario) {
      const quem = historicoService.validarUsuario(usuario);
      const marmita = buscarMarmitaOuFalhar(marmitaId);
      const item = buscarItemOuFalhar(marmita.id, itemId);
      const gramas = validarGramas(dados && dados.gramas);
      return transacao(() => {
        const editado = itemMarmitaRepository.atualizarGramas(item.id, gramas);
        historicoService.registrar({
          entidade: 'item_marmita', entidadeId: item.id, acao: 'editar', usuario: quem, antes: item, depois: editado,
        });
        return detalhar(marmita);
      });
    },

    removerItem(marmitaId, itemId, usuario) {
      const quem = historicoService.validarUsuario(usuario);
      const marmita = buscarMarmitaOuFalhar(marmitaId);
      const item = buscarItemOuFalhar(marmita.id, itemId);
      return transacao(() => {
        itemMarmitaRepository.excluir(item.id);
        historicoService.registrar({
          entidade: 'item_marmita', entidadeId: item.id, acao: 'excluir', usuario: quem, antes: item,
        });
        return detalhar(marmita);
      });
    },
  };
}

module.exports = { criarMarmitaService, calcularProteina, DIAS_SEMANA };
