// Camada de serviço (Facade): a rota chama um método daqui, e o serviço
// valida (RNF-01) e conversa com o repositório. Nada de SQL nem de req/res aqui.
const { ErroValidacao, ErroNaoEncontrado, ErroConflito } = require('./erros');

function criarAlimentoService({ alimentoRepository }) {
  function validar(dados) {
    if (!dados || typeof dados !== 'object') {
      throw new ErroValidacao('Envie os dados do alimento');
    }
    const nome = typeof dados.nome === 'string' ? dados.nome.trim() : '';
    if (nome.length === 0 || nome.length > 100) {
      throw new ErroValidacao('Nome é obrigatório (até 100 caracteres)');
    }
    const categoria = typeof dados.categoria === 'string' ? dados.categoria.trim() : '';
    if (categoria.length === 0 || categoria.length > 50) {
      throw new ErroValidacao('Categoria é obrigatória (até 50 caracteres)');
    }
    const proteina = dados.proteina_100g;
    if (typeof proteina !== 'number' || !Number.isFinite(proteina) || proteina < 0 || proteina > 100) {
      throw new ErroValidacao('Proteína por 100 g deve ser um número entre 0 e 100');
    }
    return { nome, categoria, proteina_100g: proteina };
  }

  function validarId(id) {
    const n = Number(id);
    if (!Number.isInteger(n) || n <= 0) {
      throw new ErroValidacao('Id inválido');
    }
    return n;
  }

  function buscarOuFalhar(id) {
    const alimento = alimentoRepository.buscarPorId(validarId(id));
    if (!alimento) {
      throw new ErroNaoEncontrado('Alimento não encontrado');
    }
    return alimento;
  }

  return {
    listar() {
      return alimentoRepository.listar();
    },

    buscar(id) {
      return buscarOuFalhar(id);
    },

    cadastrar(dados) {
      return alimentoRepository.inserir(validar(dados));
    },

    editar(id, dados) {
      const atual = buscarOuFalhar(id);
      return alimentoRepository.atualizar(atual.id, validar(dados));
    },

    excluir(id) {
      const atual = buscarOuFalhar(id);
      const emUso = alimentoRepository.contarMarmitasQueUsam(atual.id);
      if (emUso > 0) {
        const palavra = emUso === 1 ? 'marmita' : 'marmitas';
        throw new ErroConflito(
          `Alimento usado em ${emUso} ${palavra}; remova-o das marmitas antes de excluir`,
        );
      }
      alimentoRepository.excluir(atual.id);
    },
  };
}

module.exports = { criarAlimentoService };
