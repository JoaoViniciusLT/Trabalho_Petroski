// Camada de repositório: único lugar que grava e lê a tabela historico (ADR-002).

function criarHistoricoRepository(db) {
  return {
    inserir({ entidade, entidade_id, acao, usuario, data_hora, antes, depois }) {
      db.prepare(`INSERT INTO historico (entidade, entidade_id, acao, usuario, data_hora, antes, depois)
                  VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(entidade, entidade_id, acao, usuario, data_hora, antes, depois);
    },

    // Filtros opcionais por entidade e id. Mais recente primeiro (RF-07).
    listar({ entidade, entidade_id } = {}) {
      const condicoes = [];
      const valores = [];
      if (entidade) {
        condicoes.push('entidade = ?');
        valores.push(entidade);
      }
      if (entidade_id) {
        condicoes.push('entidade_id = ?');
        valores.push(entidade_id);
      }
      const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';
      return db
        .prepare(`SELECT id, entidade, entidade_id, acao, usuario, data_hora, antes, depois
                  FROM historico ${where} ORDER BY id DESC LIMIT 500`)
        .all(...valores);
    },
  };
}

module.exports = { criarHistoricoRepository };
