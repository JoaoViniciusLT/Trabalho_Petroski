// Camada de serviço (Facade): a rota chama um método daqui, e o serviço
// valida (RNF-01) e conversa com o repositório. Nada de SQL nem de req/res aqui.
const { ErroValidacao, ErroNaoEncontrado, ErroConflito } = require('./erros');

function criarAlimentoService({ alimentoRepository, historicoService, transacao }) {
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

    // Toda escrita: valida quem fez, grava e registra no histórico na mesma transação (ADR-002).
    cadastrar(dados, usuario) {
      const quem = historicoService.validarUsuario(usuario);
      const valido = validar(dados);
      return transacao(() => {
        const criado = alimentoRepository.inserir(valido);
        historicoService.registrar({
          entidade: 'alimento', entidadeId: criado.id, acao: 'criar', usuario: quem, depois: criado,
        });
        return criado;
      });
    },

    editar(id, dados, usuario) {
      const quem = historicoService.validarUsuario(usuario);
      const atual = buscarOuFalhar(id);
      const valido = validar(dados);
      return transacao(() => {
        const editado = alimentoRepository.atualizar(atual.id, valido);
        historicoService.registrar({
          entidade: 'alimento', entidadeId: atual.id, acao: 'editar', usuario: quem, antes: atual, depois: editado,
        });
        return editado;
      });
    },

    excluir(id, usuario) {
      const quem = historicoService.validarUsuario(usuario);
      const atual = buscarOuFalhar(id);
      const emUso = alimentoRepository.contarMarmitasQueUsam(atual.id);
      if (emUso > 0) {
        const palavra = emUso === 1 ? 'marmita' : 'marmitas';
        throw new ErroConflito(
          `Alimento usado em ${emUso} ${palavra}; remova-o das marmitas antes de excluir`,
        );
      }
      transacao(() => {
        alimentoRepository.excluir(atual.id);
        historicoService.registrar({
          entidade: 'alimento', entidadeId: atual.id, acao: 'excluir', usuario: quem, antes: atual,
        });
      });
    },
  };
}

module.exports = { criarAlimentoService };
