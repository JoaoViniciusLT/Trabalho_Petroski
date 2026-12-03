// Camada de repositório: todo o SQL da tabela alimento fica aqui (ADR-001).
// Sempre com parâmetros (?) — nunca montar SQL juntando texto do usuário.

function criarAlimentoRepository(db) {
  return {
    listar() {
      return db.prepare('SELECT id, nome, categoria, proteina_100g FROM alimento ORDER BY nome').all();
    },

    buscarPorId(id) {
      return db.prepare('SELECT id, nome, categoria, proteina_100g FROM alimento WHERE id = ?').get(id);
    },

    inserir({ nome, categoria, proteina_100g }) {
      const r = db
        .prepare('INSERT INTO alimento (nome, categoria, proteina_100g) VALUES (?, ?, ?)')
        .run(nome, categoria, proteina_100g);
      return this.buscarPorId(r.lastInsertRowid);
    },

    atualizar(id, { nome, categoria, proteina_100g }) {
      db.prepare('UPDATE alimento SET nome = ?, categoria = ?, proteina_100g = ? WHERE id = ?')
        .run(nome, categoria, proteina_100g, id);
      return this.buscarPorId(id);
    },

    excluir(id) {
      db.prepare('DELETE FROM alimento WHERE id = ?').run(id);
    },

    // Quantas marmitas diferentes usam o alimento (RF-05).
    contarMarmitasQueUsam(id) {
      return db
        .prepare('SELECT COUNT(DISTINCT marmita_id) AS total FROM item_marmita WHERE alimento_id = ?')
        .get(id).total;
    },
  };
}

module.exports = { criarAlimentoRepository };
