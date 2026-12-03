// Camada de repositório: SQL da tabela marmita (ADR-001).

function criarMarmitaRepository(db) {
  return {
    listar() {
      return db.prepare('SELECT id, nome, dia_semana FROM marmita ORDER BY id').all();
    },

    buscarPorId(id) {
      return db.prepare('SELECT id, nome, dia_semana FROM marmita WHERE id = ?').get(id);
    },

    inserir({ nome, dia_semana }) {
      const r = db.prepare('INSERT INTO marmita (nome, dia_semana) VALUES (?, ?)').run(nome, dia_semana);
      return this.buscarPorId(r.lastInsertRowid);
    },

    atualizar(id, { nome, dia_semana }) {
      db.prepare('UPDATE marmita SET nome = ?, dia_semana = ? WHERE id = ?').run(nome, dia_semana, id);
      return this.buscarPorId(id);
    },

    // Os itens da marmita saem junto (ON DELETE CASCADE na tabela item_marmita).
    excluir(id) {
      db.prepare('DELETE FROM marmita WHERE id = ?').run(id);
    },
  };
}

module.exports = { criarMarmitaRepository };
