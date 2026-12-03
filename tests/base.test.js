const request = require('supertest');
const { abrirBanco } = require('../src/db/database');
const { criarApp } = require('../src/app');

describe('Base do projeto (ADR-001, RNF-02)', () => {
  test('o servidor responde', async () => {
    const { app } = criarApp(abrirBanco(':memory:'));
    const res = await request(app).get('/saude');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('cria as 4 tabelas combinadas', () => {
    const db = abrirBanco(':memory:');
    const tabelas = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all()
      .map((t) => t.name);
    expect(tabelas).toEqual(['alimento', 'historico', 'item_marmita', 'marmita']);
  });

  test('as chaves estrangeiras estão ligadas', () => {
    const db = abrirBanco(':memory:');
    expect(db.pragma('foreign_keys', { simple: true })).toBe(1);
  });

  test('rota inexistente devolve 404 em JSON', async () => {
    const { app } = criarApp(abrirBanco(':memory:'));
    const res = await request(app).get('/nao-existe');
    expect(res.status).toBe(404);
    expect(res.body.erro).toBeDefined();
  });
});
