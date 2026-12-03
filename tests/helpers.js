// Cria um app com banco em memória: cada teste começa com o banco vazio.
const request = require('supertest');
const { abrirBanco } = require('../src/db/database');
const { criarApp } = require('../src/app');

// api: cliente HTTP que já envia o cabeçalho X-Usuario em toda requisição (RF-06).
function criarAppDeTeste(arquivo = ':memory:') {
  const { app, db } = criarApp(abrirBanco(arquivo));
  const api = request.agent(app).set('X-Usuario', 'Teste');
  return { app, db, api };
}

const FRANGO = { nome: 'Frango', categoria: 'Carne', proteina_100g: 31 };
const ARROZ = { nome: 'Arroz', categoria: 'Grão', proteina_100g: 2.5 };

module.exports = { criarAppDeTeste, FRANGO, ARROZ };
