const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { criarAppDeTeste, FRANGO } = require('./helpers');

describe('H-01: cadastrar alimento (RF-01, RNF-01)', () => {
  let app;
  beforeEach(() => {
    ({ app } = criarAppDeTeste());
  });

  test('critério 1: o alimento cadastrado aparece na listagem com nome, categoria e proteína', async () => {
    const criado = await request(app).post('/alimentos').send(FRANGO);
    expect(criado.status).toBe(201);

    const lista = await request(app).get('/alimentos');
    expect(lista.body).toEqual([{ id: criado.body.id, ...FRANGO }]);
  });

  test.each([
    ['nome vazio', { ...FRANGO, nome: '   ' }, /Nome/],
    ['categoria ausente', { nome: 'Frango', proteina_100g: 31 }, /Categoria/],
    ['proteína negativa', { ...FRANGO, proteina_100g: -1 }, /Proteína/],
    ['proteína acima de 100', { ...FRANGO, proteina_100g: 101 }, /Proteína/],
    ['proteína em texto', { ...FRANGO, proteina_100g: '31' }, /Proteína/],
  ])('critério 2: recusa %s com 400, mensagem do campo e nada gravado', async (_caso, dados, mensagem) => {
    const res = await request(app).post('/alimentos').send(dados);
    expect(res.status).toBe(400);
    expect(res.body.erro).toMatch(mensagem);

    const lista = await request(app).get('/alimentos');
    expect(lista.body).toEqual([]);
  });

  test('aceita proteína 0 (ex.: azeite)', async () => {
    const res = await request(app).post('/alimentos').send({ nome: 'Azeite', categoria: 'Óleo', proteina_100g: 0 });
    expect(res.status).toBe(201);
  });
});

describe('H-01 critério 3: os dados continuam depois de reiniciar (RNF-02)', () => {
  test('o alimento continua no banco ao abrir o app de novo', async () => {
    const arquivo = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'uimarmita-')), 'teste.db');
    const primeiro = criarAppDeTeste(arquivo);
    await request(primeiro.app).post('/alimentos').send(FRANGO);
    primeiro.db.close();

    const segundo = criarAppDeTeste(arquivo);
    const lista = await request(segundo.app).get('/alimentos');
    expect(lista.body).toHaveLength(1);
    expect(lista.body[0].nome).toBe('Frango');
    segundo.db.close();
  });
});

describe('H-02 a H-04: listar, editar e excluir alimentos (RF-01, RF-05)', () => {
  let app;
  let db;
  beforeEach(() => {
    ({ app, db } = criarAppDeTeste());
  });

  test('H-02: lista vazia quando não há alimentos', async () => {
    const res = await request(app).get('/alimentos');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('H-03: editar muda o valor na listagem', async () => {
    const { body } = await request(app).post('/alimentos').send(FRANGO);
    const res = await request(app).put(`/alimentos/${body.id}`).send({ ...FRANGO, proteina_100g: 32 });
    expect(res.status).toBe(200);
    expect(res.body.proteina_100g).toBe(32);
  });

  test('H-03: valor inválido na edição é recusado e mantém o valor antigo', async () => {
    const { body } = await request(app).post('/alimentos').send(FRANGO);
    const res = await request(app).put(`/alimentos/${body.id}`).send({ ...FRANGO, proteina_100g: -5 });
    expect(res.status).toBe(400);
    const atual = await request(app).get(`/alimentos/${body.id}`);
    expect(atual.body.proteina_100g).toBe(31);
  });

  test('H-04: excluir remove o alimento da listagem', async () => {
    const { body } = await request(app).post('/alimentos').send(FRANGO);
    const res = await request(app).delete(`/alimentos/${body.id}`);
    expect(res.status).toBe(204);
    const lista = await request(app).get('/alimentos');
    expect(lista.body).toEqual([]);
  });

  test('H-04 / RF-05: recusa excluir alimento usado em marmita', async () => {
    const { body } = await request(app).post('/alimentos').send(FRANGO);
    // Prepara o cenário direto no banco, porque o cadastro de marmitas é de outra história.
    const marmita = db.prepare("INSERT INTO marmita (nome, dia_semana) VALUES ('Almoço', 'segunda-feira')").run();
    db.prepare('INSERT INTO item_marmita (marmita_id, alimento_id, gramas) VALUES (?, ?, 150)')
      .run(marmita.lastInsertRowid, body.id);

    const res = await request(app).delete(`/alimentos/${body.id}`);
    expect(res.status).toBe(409);
    expect(res.body.erro).toBe('Alimento usado em 1 marmita; remova-o das marmitas antes de excluir');
  });

  test.each([
    ['inexistente', '999', 404],
    ['com id inválido', 'abc', 400],
  ])('alimento %s devolve o erro certo', async (_caso, id, status) => {
    const res = await request(app).get(`/alimentos/${id}`);
    expect(res.status).toBe(status);
  });
});
