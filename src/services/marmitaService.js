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

function criarMarmitaService({ marmitaRepository, itemMarmitaRepository, alimentoRepository }) {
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

    criar(dados) {
      return detalhar(marmitaRepository.inserir(validar(dados)));
    },

    editar(id, dados) {
      const atual = buscarMarmitaOuFalhar(id);
      return detalhar(marmitaRepository.atualizar(atual.id, validar(dados)));
    },

    excluir(id) {
      const atual = buscarMarmitaOuFalhar(id);
      marmitaRepository.excluir(atual.id);
    },

    // H-06: se o alimento já está na marmita, soma as gramas no item existente.
    adicionarItem(marmitaId, dados) {
      const marmita = buscarMarmitaOuFalhar(marmitaId);
      const alimentoId = validarId(dados && dados.alimento_id);
      const gramas = validarGramas(dados.gramas);
      if (!alimentoRepository.buscarPorId(alimentoId)) {
        throw new ErroNaoEncontrado('Alimento não encontrado');
      }
      const existente = itemMarmitaRepository.buscarPorMarmitaEAlimento(marmita.id, alimentoId);
      if (existente) {
        itemMarmitaRepository.atualizarGramas(existente.id, validarGramas(existente.gramas + gramas));
      } else {
        itemMarmitaRepository.inserir({ marmita_id: marmita.id, alimento_id: alimentoId, gramas });
      }
      return detalhar(marmita);
    },

    alterarItem(marmitaId, itemId, dados) {
      const marmita = buscarMarmitaOuFalhar(marmitaId);
      const item = buscarItemOuFalhar(marmita.id, itemId);
      itemMarmitaRepository.atualizarGramas(item.id, validarGramas(dados && dados.gramas));
      return detalhar(marmita);
    },

    removerItem(marmitaId, itemId) {
      const marmita = buscarMarmitaOuFalhar(marmitaId);
      const item = buscarItemOuFalhar(marmita.id, itemId);
      itemMarmitaRepository.excluir(item.id);
      return detalhar(marmita);
    },
  };
}

module.exports = { criarMarmitaService, calcularProteina, DIAS_SEMANA };
