const request = require('supertest');
const { criarAppDeTeste, FRANGO, ARROZ } = require('./helpers');
const { abrirBanco, criarTransacao } = require('../src/db/database');
const { criarAlimentoRepository } = require('../src/repositories/alimentoRepository');
const { criarAlimentoService } = require('../src/services/alimentoService');

const ALMOCO = { nome: 'Almoço segunda', dia_semana: 'segunda-feira' };

describe('RF-06: registrar quem, quando e o que mudou', () => {
  let app;
  let api;
  beforeEach(() => {
    ({ app, api } = criarAppDeTeste());
  });

  async function historicoDe(entidade, id) {
    return (await api.get(`/historico?entidade=${entidade}&entidade_id=${id}`)).body;
  }

  test('critério 1 (criação): registra ação, usuário, data e hora, antes vazio e depois com os dados', async () => {
    const antes = Date.now();
    const { body: frango } = await request(app).post('/alimentos').set('X-Usuario', 'Matheus').send(FRANGO);
    const [registro] = await historicoDe('alimento', frango.id);

    expect(registro).toMatchObject({ entidade: 'alimento', entidade_id: frango.id, acao: 'criar', usuario: 'Matheus' });
    expect(registro.antes).toBeNull();
    expect(registro.depois).toEqual(frango);
    expect(new Date(registro.data_hora).getTime()).toBeGreaterThanOrEqual(antes - 1000);
  });

  test('critério 2 (edição): guarda o valor antigo em "antes" e o novo em "depois"', async () => {
    const { body: frango } = await api.post('/alimentos').send(FRANGO);
    await api.put(`/alimentos/${frango.id}`).send({ ...FRANGO, proteina_100g: 32 });
    const [edicao] = await historicoDe('alimento', frango.id);

    expect(edicao.acao).toBe('editar');
    expect(edicao.antes.proteina_100g).toBe(31);
    expect(edicao.depois.proteina_100g).toBe(32);
  });

  test('critério 3 (exclusão): guarda os dados em "antes" e "depois" vazio', async () => {
    const { body: frango } = await api.post('/alimentos').send(FRANGO);
    await api.delete(`/alimentos/${frango.id}`);
    const [exclusao] = await historicoDe('alimento', frango.id);

    expect(exclusao.acao).toBe('excluir');
    expect(exclusao.antes).toEqual(frango);
    expect(exclusao.depois).toBeNull();
  });

  test.each([
    ['criar alimento', (a) => a.post('/alimentos').send(FRANGO)],
    ['criar marmita', (a) => a.post('/marmitas').send(ALMOCO)],
  ])('critério 4: %s sem X-Usuario é recusado com 400 e nada é gravado', async (_caso, enviar) => {
    const res = await enviar(request(app));
    expect(res.status).toBe(400);
    expect(res.body.erro).toMatch(/X-Usuario/);
    expect((await api.get('/alimentos')).body).toEqual([]);
    expect((await api.get('/marmitas')).body).toEqual([]);
    expect((await api.get('/historico')).body).toEqual([]);
  });

  test('critério 4: editar e excluir sem X-Usuario também são recusados', async () => {
    const { body: frango } = await api.post('/alimentos').send(FRANGO);
    expect((await request(app).put(`/alimentos/${frango.id}`).send(FRANGO)).status).toBe(400);
    expect((await request(app).delete(`/alimentos/${frango.id}`)).status).toBe(400);
    expect((await api.get(`/alimentos/${frango.id}`)).status).toBe(200);
  });

  test('critério 5: operação recusada (dado inválido ou alimento em uso) não gera registro', async () => {
    await api.post('/alimentos').send({ ...FRANGO, proteina_100g: -1 });
    expect((await api.get('/historico')).body).toEqual([]);

    const { body: frango } = await api.post('/alimentos').send(FRANGO);
    const { body: marmita } = await api.post('/marmitas').send(ALMOCO);
    await api.post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: frango.id, gramas: 150 });
    const total = (await api.get('/historico')).body.length;

    const recusa = await api.delete(`/alimentos/${frango.id}`);
    expect(recusa.status).toBe(409);
    expect((await api.get('/historico')).body).toHaveLength(total);
  });

  test('as 9 operações de escrita ficam registradas (alimento, marmita e item)', async () => {
    const { body: frango } = await api.post('/alimentos').send(FRANGO);
    const { body: arroz } = await api.post('/alimentos').send(ARROZ);
    await api.put(`/alimentos/${arroz.id}`).send({ ...ARROZ, proteina_100g: 2.6 });
    const { body: marmita } = await api.post('/marmitas').send(ALMOCO);
    await api.put(`/marmitas/${marmita.id}`).send({ ...ALMOCO, nome: 'Almoço' });
    const comItem = (await api.post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: frango.id, gramas: 100 })).body;
    const itemId = comItem.itens[0].id;
    await api.post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: frango.id, gramas: 50 }); // soma = editar
    await api.put(`/marmitas/${marmita.id}/itens/${itemId}`).send({ gramas: 200 });
    await api.delete(`/marmitas/${marmita.id}/itens/${itemId}`);
    await api.delete(`/marmitas/${marmita.id}`);
    await api.delete(`/alimentos/${frango.id}`);

    const acoes = (await api.get('/historico')).body.map((r) => `${r.entidade}:${r.acao}`).reverse();
    expect(acoes).toEqual([
      'alimento:criar', 'alimento:criar', 'alimento:editar',
      'marmita:criar', 'marmita:editar',
      'item_marmita:criar', 'item_marmita:editar', 'item_marmita:editar', 'item_marmita:excluir',
      'marmita:excluir', 'alimento:excluir',
    ]);
  });

  test('excluir a marmita registra também a exclusão dos itens que saem junto', async () => {
    const { body: frango } = await api.post('/alimentos').send(FRANGO);
    const { body: marmita } = await api.post('/marmitas').send(ALMOCO);
    const { body: comItem } = await api.post(`/marmitas/${marmita.id}/itens`).send({ alimento_id: frango.id, gramas: 100 });
    await api.delete(`/marmitas/${marmita.id}`);

    const [exclusaoItem] = await historicoDe('item_marmita', comItem.itens[0].id);
    expect(exclusaoItem.acao).toBe('excluir');
  });

  test('aceita nome com acento enviado codificado pela tela', async () => {
    await request(app).post('/alimentos').set('X-Usuario', encodeURIComponent('João Vitor')).send(FRANGO);
    const [registro] = (await api.get('/historico')).body;
    expect(registro.usuario).toBe('João Vitor');
  });

  test('se o registro do histórico falhar, a operação é desfeita (mesma transação, ADR-002)', () => {
    const db = abrirBanco(':memory:');
    const alimentoRepository = criarAlimentoRepository(db);
    const historicoQueFalha = {
      validarUsuario: (u) => u,
      registrar: () => {
        throw new Error('falha simulada no histórico');
      },
    };
    const service = criarAlimentoService({
      alimentoRepository, historicoService: historicoQueFalha, transacao: criarTransacao(db),
    });

    expect(() => service.cadastrar(FRANGO, 'Teste')).toThrow('falha simulada');
    expect(alimentoRepository.listar()).toEqual([]);
  });
});

describe('RF-07: consultar o histórico', () => {
  let api;
  beforeEach(() => {
    ({ api } = criarAppDeTeste());
  });

  test('critério 1: lista do mais recente para o mais antigo', async () => {
    await api.post('/alimentos').send(FRANGO);
    await api.post('/alimentos').send(ARROZ);
    const res = await api.get('/historico');
    expect(res.status).toBe(200);
    expect(res.body.map((r) => r.depois.nome)).toEqual(['Arroz', 'Frango']);
  });

  test('critério 2: filtro por entidade e id mostra só aquele item', async () => {
    const { body: frango } = await api.post('/alimentos').send(FRANGO);
    await api.post('/alimentos').send(ARROZ);
    await api.post('/marmitas').send(ALMOCO);
    const res = await api.get(`/historico?entidade=alimento&entidade_id=${frango.id}`);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].depois.nome).toBe('Frango');
  });

  test('critério 3: o histórico de um item excluído continua consultável', async () => {
    const { body: frango } = await api.post('/alimentos').send(FRANGO);
    await api.delete(`/alimentos/${frango.id}`);
    const res = await api.get(`/historico?entidade=alimento&entidade_id=${frango.id}`);
    expect(res.body.map((r) => r.acao)).toEqual(['excluir', 'criar']);
  });

  test.each([
    ['entidade desconhecida', '/historico?entidade=usuario'],
    ['id inválido', '/historico?entidade=alimento&entidade_id=abc'],
  ])('recusa filtro com %s (400)', async (_caso, url) => {
    expect((await api.get(url)).status).toBe(400);
  });

  test('consultar não exige X-Usuario', async () => {
    const { app } = criarAppDeTeste();
    expect((await request(app).get('/historico')).status).toBe(200);
  });
});

describe('RNF-07: desempenho da consulta do histórico', () => {
  test('com 1.000 registros, a consulta filtrada por um item responde em até 2 s', async () => {
    const { api, db } = criarAppDeTeste();
    const inserir = db.prepare(`INSERT INTO historico (entidade, entidade_id, acao, usuario, data_hora, antes, depois)
                                VALUES ('alimento', ?, 'editar', 'Teste', ?, '{}', '{}')`);
    db.transaction(() => {
      for (let i = 0; i < 1000; i++) inserir.run((i % 100) + 1, new Date().toISOString());
    })();

    const inicio = performance.now();
    const res = await api.get('/historico?entidade=alimento&entidade_id=7');
    const tempo = performance.now() - inicio;

    expect(res.body).toHaveLength(10);
    expect(tempo).toBeLessThan(2000);
  });
});
