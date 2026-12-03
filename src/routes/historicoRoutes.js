// Camada de apresentação da consulta do histórico (RF-07).
const express = require('express');

function criarRotasHistorico(historicoService) {
  const router = express.Router();

  // GET /historico?entidade=alimento&entidade_id=1
  router.get('/', (req, res) => {
    res.json(historicoService.listar({
      entidade: req.query.entidade,
      entidade_id: req.query.entidade_id,
    }));
  });

  return router;
}

module.exports = { criarRotasHistorico };
