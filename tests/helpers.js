// Cria um app com banco em memória: cada teste começa com o banco vazio.
const { abrirBanco } = require('../src/db/database');
const { criarApp } = require('../src/app');

function criarAppDeTeste(arquivo = ':memory:') {
  return criarApp(abrirBanco(arquivo));
}

const FRANGO = { nome: 'Frango', categoria: 'Carne', proteina_100g: 31 };
const ARROZ = { nome: 'Arroz', categoria: 'Grão', proteina_100g: 2.5 };

module.exports = { criarAppDeTeste, FRANGO, ARROZ };
