// Camada de banco: abre a conexão com o SQLite e cria as tabelas.
// Só os repositórios usam este módulo (regra do ADR-001).
const Database = require('better-sqlite3');

const ESQUEMA = `
  CREATE TABLE IF NOT EXISTS alimento (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    categoria TEXT NOT NULL,
    proteina_100g REAL NOT NULL CHECK (proteina_100g >= 0 AND proteina_100g <= 100)
  );

  CREATE TABLE IF NOT EXISTS marmita (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    dia_semana TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS item_marmita (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    marmita_id INTEGER NOT NULL REFERENCES marmita(id) ON DELETE CASCADE,
    alimento_id INTEGER NOT NULL REFERENCES alimento(id),
    gramas INTEGER NOT NULL CHECK (gramas > 0)
  );

  CREATE TABLE IF NOT EXISTS historico (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entidade TEXT NOT NULL,
    entidade_id INTEGER NOT NULL,
    acao TEXT NOT NULL CHECK (acao IN ('criar', 'editar', 'excluir')),
    usuario TEXT NOT NULL,
    data_hora TEXT NOT NULL,
    antes TEXT,
    depois TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_historico_entidade ON historico (entidade, entidade_id);
`;

// arquivo: caminho do banco; ':memory:' cria um banco temporário (usado nos testes).
function abrirBanco(arquivo = process.env.DB_FILE || 'marmita.db') {
  const db = new Database(arquivo);
  db.pragma('foreign_keys = ON'); // RNF-02: o SQLite vem com as chaves estrangeiras desligadas
  db.exec(ESQUEMA);
  return db;
}

// Devolve uma função que roda um bloco dentro de uma transação: se algo der erro,
// nada do bloco fica gravado (usado pelo histórico, ADR-002).
function criarTransacao(db) {
  return (bloco) => db.transaction(bloco)();
}

module.exports = { abrirBanco, criarTransacao };
