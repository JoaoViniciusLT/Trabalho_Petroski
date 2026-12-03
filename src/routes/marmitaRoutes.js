// Camada de apresentação das marmitas e dos itens: só HTTP <-> serviço (ADR-001).
const express = require('express');

function criarRotasMarmita(marmitaService) {
  const router = express.Router();

  router.get('/', (_req, res) => {
    res.json(marmitaService.listar());
  });

  router.get('/:id', (req, res) => {
    res.json(marmitaService.buscar(req.params.id));
  });

  router.post('/', (req, res) => {
    res.status(201).json(marmitaService.criar(req.body));
  });

  router.put('/:id', (req, res) => {
    res.json(marmitaService.editar(req.params.id, req.body));
  });

  router.delete('/:id', (req, res) => {
    marmitaService.excluir(req.params.id);
    res.status(204).end();
  });

  router.post('/:id/itens', (req, res) => {
    res.status(201).json(marmitaService.adicionarItem(req.params.id, req.body));
  });

  router.put('/:id/itens/:itemId', (req, res) => {
    res.json(marmitaService.alterarItem(req.params.id, req.params.itemId, req.body));
  });

  router.delete('/:id/itens/:itemId', (req, res) => {
    res.json(marmitaService.removerItem(req.params.id, req.params.itemId));
  });

  return router;
}

module.exports = { criarRotasMarmita };
