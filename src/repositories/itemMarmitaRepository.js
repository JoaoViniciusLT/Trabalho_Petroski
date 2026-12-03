// Camada de repositório: SQL da tabela item_marmita (ADR-001).
// As consultas trazem a proteína do alimento, mas a CONTA fica no serviço.

const COLUNAS = `
  i.id, i.marmita_id, i.alimento_id, i.gramas,
  a.nome AS alimento, a.proteina_100g
`;

function criarItemMarmitaRepository(db) {
  return {
    listarPorMarmita(marmitaId) {
      return db
        .prepare(`SELECT ${COLUNAS} FROM item_marmita i JOIN alimento a ON a.id = i.alimento_id
                  WHERE i.marmita_id = ? ORDER BY i.id`)
        .all(marmitaId);
    },

    // Uma consulta só para todas as marmitas (evita uma consulta por marmita — RNF-03).
    listarTodos() {
      return db
        .prepare(`SELECT ${COLUNAS} FROM item_marmita i JOIN alimento a ON a.id = i.alimento_id`)
        .all();
    },

    buscarPorId(id) {
      return db.prepare('SELECT id, marmita_id, alimento_id, gramas FROM item_marmita WHERE id = ?').get(id);
    },

    buscarPorMarmitaEAlimento(marmitaId, alimentoId) {
      return db
        .prepare('SELECT id, marmita_id, alimento_id, gramas FROM item_marmita WHERE marmita_id = ? AND alimento_id = ?')
        .get(marmitaId, alimentoId);
    },

    inserir({ marmita_id, alimento_id, gramas }) {
      const r = db
        .prepare('INSERT INTO item_marmita (marmita_id, alimento_id, gramas) VALUES (?, ?, ?)')
        .run(marmita_id, alimento_id, gramas);
      return this.buscarPorId(r.lastInsertRowid);
    },

    atualizarGramas(id, gramas) {
      db.prepare('UPDATE item_marmita SET gramas = ? WHERE id = ?').run(gramas, id);
      return this.buscarPorId(id);
    },

    excluir(id) {
      db.prepare('DELETE FROM item_marmita WHERE id = ?').run(id);
    },
  };
}

module.exports = { criarItemMarmitaRepository };
