// Ponto de entrada: abre o banco e sobe o servidor na porta 3000.
const { abrirBanco } = require('./db/database');
const { criarApp } = require('./app');

const PORTA = Number(process.env.PORT) || 3000;
const { app } = criarApp(abrirBanco());

app.listen(PORTA, () => {
  console.log(`UIMarmita rodando em http://localhost:${PORTA}`);
});
