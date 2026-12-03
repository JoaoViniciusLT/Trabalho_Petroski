// Monta a aplicação Express. Não chama listen(), para os testes usarem o app direto.
const path = require('path');
const express = require('express');
const { criarTransacao } = require('./db/database');
const { criarHistoricoRepository } = require('./repositories/historicoRepository');
const { criarHistoricoService } = require('./services/historicoService');
const { criarRotasHistorico } = require('./routes/historicoRoutes');
const { criarAlimentoRepository } = require('./repositories/alimentoRepository');
const { criarAlimentoService } = require('./services/alimentoService');
const { criarRotasAlimento } = require('./routes/alimentoRoutes');
const { criarMarmitaRepository } = require('./repositories/marmitaRepository');
const { criarItemMarmitaRepository } = require('./repositories/itemMarmitaRepository');
const { criarMarmitaService } = require('./services/marmitaService');
const { criarRotasMarmita } = require('./routes/marmitaRoutes');

function criarApp(db) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.get('/saude', (_req, res) => res.json({ status: 'ok' }));

  // As rotas de cada história são registradas aqui.
  const transacao = criarTransacao(db);
  const historicoService = criarHistoricoService({ historicoRepository: criarHistoricoRepository(db) });
  const alimentoRepository = criarAlimentoRepository(db);
  const alimentoService = criarAlimentoService({ alimentoRepository, historicoService, transacao });
  const marmitaService = criarMarmitaService({
    marmitaRepository: criarMarmitaRepository(db),
    itemMarmitaRepository: criarItemMarmitaRepository(db),
    alimentoRepository,
    historicoService,
    transacao,
  });
  app.use('/alimentos', criarRotasAlimento(alimentoService));
  app.use('/marmitas', criarRotasMarmita(marmitaService));
  app.use('/historico', criarRotasHistorico(historicoService));

  app.use((_req, res) => res.status(404).json({ erro: 'Rota não encontrada' }));

  // Tratamento central de erros: erros de regra viram 400/404/409; o resto vira 500
  // sem detalhes internos (para não expor o código ou o banco).
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ erro: 'JSON inválido' });
    }
    if (err.status && err.status < 500) {
      return res.status(err.status).json({ erro: err.message });
    }
    console.error(err);
    return res.status(500).json({ erro: 'Erro interno' });
  });

  return { app, db };
}

module.exports = { criarApp };
