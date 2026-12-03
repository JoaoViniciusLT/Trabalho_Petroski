// Ponto central do histórico de alterações (ADR-002, RF-06, RF-07).
// Os serviços de alimento e marmita chamam registrar() em toda criação, edição e exclusão.
const { ErroValidacao } = require('./erros');

const ENTIDADES = ['alimento', 'marmita', 'item_marmita'];
const ACOES = ['criar', 'editar', 'excluir'];

function criarHistoricoService({ historicoRepository, agora = () => new Date() }) {
  return {
    // RF-06 critério 4: sem o nome de quem fez, a operação é recusada.
    validarUsuario(usuario) {
      const nome = typeof usuario === 'string' ? usuario.trim() : '';
      if (nome.length === 0 || nome.length > 50) {
        throw new ErroValidacao('Informe quem está fazendo a alteração no cabeçalho X-Usuario (até 50 caracteres)');
      }
      return nome;
    },

    registrar({ entidade, entidadeId, acao, usuario, antes = null, depois = null }) {
      if (!ENTIDADES.includes(entidade) || !ACOES.includes(acao)) {
        throw new Error(`Registro de histórico inválido: ${entidade}/${acao}`);
      }
      historicoRepository.inserir({
        entidade,
        entidade_id: entidadeId,
        acao,
        usuario: this.validarUsuario(usuario),
        data_hora: agora().toISOString(),
        antes: antes === null ? null : JSON.stringify(antes),
        depois: depois === null ? null : JSON.stringify(depois),
      });
    },

    listar(filtros = {}) {
      const { entidade, entidade_id } = filtros;
      if (entidade !== undefined && !ENTIDADES.includes(entidade)) {
        throw new ErroValidacao(`Entidade deve ser uma destas: ${ENTIDADES.join(', ')}`);
      }
      let id;
      if (entidade_id !== undefined) {
        id = Number(entidade_id);
        if (!Number.isInteger(id) || id <= 0) {
          throw new ErroValidacao('Id inválido');
        }
      }
      return historicoRepository.listar({ entidade, entidade_id: id }).map((r) => ({
        ...r,
        antes: r.antes === null ? null : JSON.parse(r.antes),
        depois: r.depois === null ? null : JSON.parse(r.depois),
      }));
    },
  };
}

module.exports = { criarHistoricoService };
