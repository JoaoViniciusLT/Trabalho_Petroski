const request = require('supertest');
const { criarAppDeTeste, FRANGO, ARROZ } = require('./helpers');

const ALMOCO = { nome: 'Almoço segunda', dia_semana: 'segunda-feira' };

describe('H-05: criar marmita (RF-02, RNF-01)', () => {
  let app;
  beforeEach(() => {
    ({ app } = criarAppDeTeste());
  });

  test('critério 1: a marmita criada aparece na listagem com 0,0 g de proteína', async () => {
    const criada = await request(app).post('/marmitas').send(ALMOCO);
    expect(criada.status).toBe(201);

    const lista = await request(app).get('/marmitas');
    expect(lista.body).toEqual([{ id: criada.body.id, ...ALMOCO, proteina_total: 0 }]);
  });

  test.each([
    ['dia inválido', { ...ALMOCO, dia_semana: 'feriado' }, /Dia da semana/],
    ['dia ausente', { nome: 'Almoço' }, /Dia da semana/],
    ['nome vazio', { ...ALMOCO, nome: '' }, /Nome/],
  ])('critério 2: recusa %s com 400 e mensagem clara', async (_caso, dados, mensagem) => {
    const res = await request(app).post('/marmitas').send(dados);
    expect(res.status).toBe(400);
    expect(res.body.erro).toMatch(mensagem);
    const lista = await request(app).get('/marmitas');
    expect(lista.body).toEqual([]);
  });
});

describe('H-06: adicionar alimento à marmita (RF-03, RF-04, RNF-01)', () => {
  let app;
  let marmita;
  let frango;
  let arroz;
  beforeEach(async () => {
    ({ app } = criarAppDeTeste());
    marmita = (await request(app).post('/marmitas').send(ALMOCO)).body;
    frango = (await request(app).post('/alimentos').send(FRANGO)).body;
    arroz = (await request(app).post('/alimentos').send(ARROZ)).body;
  });

  test('critério 1: 150 g de Frango + 100 g de Arroz mostram 49,0 g', async () => {
    await request(app).post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: frango.id, gramas: 150 });
    const res = await request(app).post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: arroz.id, gramas: 100 });
    expect(res.status).toBe(201);
    expect(res.body.proteina_total).toBe(49);
    expect(res.body.itens).toHaveLength(2);
  });

  test('critério 2: alimento repetido soma as gramas, sem linha duplicada', async () => {
    await request(app).post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: frango.id, gramas: 100 });
    const res = await request(app).post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: frango.id, gramas: 50 });
    expect(res.body.itens).toHaveLength(1);
    expect(res.body.itens[0].gramas).toBe(150);
  });

  test.each([
    ['gramas zero', { gramas: 0 }],
    ['gramas negativas', { gramas: -10 }],
    ['gramas acima de 2000', { gramas: 2001 }],
    ['gramas quebradas', { gramas: 10.5 }],
    ['gramas em texto', { gramas: '100' }],
  ])('recusa %s com a mensagem da mini-spec e não grava', async (_caso, dados) => {
    const res = await request(app).post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: frango.id, ...dados });
    expect(res.status).toBe(400);
    expect(res.body.erro).toBe('Quantidade deve ser entre 1 e 2000 g');
    const atual = await request(app).get(`/marmitas/${marmita.id}`);
    expect(atual.body.itens).toEqual([]);
  });

  test('recusa quando a soma do alimento repetido passa de 2000 g', async () => {
    await request(app).post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: frango.id, gramas: 1500 });
    const res = await request(app).post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: frango.id, gramas: 600 });
    expect(res.status).toBe(400);
  });

  test('recusa alimento ou marmita inexistentes com 404', async () => {
    const semAlimento = await request(app).post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: 999, gramas: 100 });
    expect(semAlimento.status).toBe(404);
    const semMarmita = await request(app).post('/marmitas/999/itens').send({ alimento_id: frango.id, gramas: 100 });
    expect(semMarmita.status).toBe(404);
  });

  test('H-03 + RF-04: editar a proteína do alimento muda o total (o total não fica gravado)', async () => {
    await request(app).post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: frango.id, gramas: 100 });
    await request(app).put(`/alimentos/${frango.id}`).send({ ...FRANGO, proteina_100g: 20 });
    const res = await request(app).get(`/marmitas/${marmita.id}`);
    expect(res.body.proteina_total).toBe(20);
  });
});

describe('H-08 e H-10: ajustar itens, editar e excluir marmita (RF-02, RF-03)', () => {
  let app;
  let marmita;
  let item;
  beforeEach(async () => {
    ({ app } = criarAppDeTeste());
    marmita = (await request(app).post('/marmitas').send(ALMOCO)).body;
    const frango = (await request(app).post('/alimentos').send(FRANGO)).body;
    const res = await request(app).post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: frango.id, gramas: 150 });
    item = res.body.itens[0];
  });

  test('H-08: alterar as gramas recalcula o total', async () => {
    const res = await request(app).put(`/marmitas/${marmita.id}/itens/${item.id}`).send({ gramas: 200 });
    expect(res.status).toBe(200);
    expect(res.body.proteina_total).toBe(62);
  });

  test('H-08: remover o item deixa a marmita com 0,0 g e mantém o alimento', async () => {
    const res = await request(app).delete(`/marmitas/${marmita.id}/itens/${item.id}`);
    expect(res.body.itens).toEqual([]);
    expect(res.body.proteina_total).toBe(0);
    const alimentos = await request(app).get('/alimentos');
    expect(alimentos.body).toHaveLength(1);
  });

  test('H-08: não deixa mexer em item de outra marmita', async () => {
    const outra = (await request(app).post('/marmitas').send({ nome: 'Jantar', dia_semana: 'terça-feira' })).body;
    const res = await request(app).put(`/marmitas/${outra.id}/itens/${item.id}`).send({ gramas: 10 });
    expect(res.status).toBe(404);
  });

  test('H-10: editar nome e dia', async () => {
    const res = await request(app).put(`/marmitas/${marmita.id}`).send({ nome: 'Almoço terça', dia_semana: 'terça-feira' });
    expect(res.body.nome).toBe('Almoço terça');
    expect(res.body.dia_semana).toBe('terça-feira');
  });

  test('H-10: excluir a marmita remove os itens dela', async () => {
    const res = await request(app).delete(`/marmitas/${marmita.id}`);
    expect(res.status).toBe(204);
    const lista = await request(app).get('/marmitas');
    expect(lista.body).toEqual([]);
  });
});

describe('RNF-03: desempenho da listagem de marmitas', () => {
  test('com 200 alimentos e 50 marmitas de 5 itens, GET /marmitas responde em menos de 500 ms (média de 10)', async () => {
    const { app, db } = criarAppDeTeste();
    const inserirAlimento = db.prepare('INSERT INTO alimento (nome, categoria, proteina_100g) VALUES (?, ?, ?)');
    const inserirMarmita = db.prepare('INSERT INTO marmita (nome, dia_semana) VALUES (?, ?)');
    const inserirItem = db.prepare('INSERT INTO item_marmita (marmita_id, alimento_id, gramas) VALUES (?, ?, ?)');
    db.transaction(() => {
      for (let a = 1; a <= 200; a++) inserirAlimento.run(`Alimento ${a}`, 'Teste', (a % 30) + 1);
      for (let m = 1; m <= 50; m++) {
        const id = inserirMarmita.run(`Marmita ${m}`, 'segunda-feira').lastInsertRowid;
        for (let i = 0; i < 5; i++) inserirItem.run(id, ((m * 5 + i) % 200) + 1, 100);
      }
    })();

    const inicio = performance.now();
    for (let n = 0; n < 10; n++) {
      const res = await request(app).get('/marmitas');
      expect(res.body).toHaveLength(50);
    }
    const media = (performance.now() - inicio) / 10;
    expect(media).toBeLessThan(500);
  });
});
