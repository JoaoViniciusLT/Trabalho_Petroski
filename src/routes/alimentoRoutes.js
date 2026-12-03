// Camada de apresentação: só traduz HTTP <-> serviço. Sem regra e sem SQL (ADR-001).
const express = require('express');

function criarRotasAlimento(alimentoService) {
  const router = express.Router();

  router.get('/', (_req, res) => {
    res.json(alimentoService.listar());
  });

  router.get('/:id', (req, res) => {
    res.json(alimentoService.buscar(req.params.id));
  });

  router.post('/', (req, res) => {
    res.status(201).json(alimentoService.cadastrar(req.body));
  });

  router.put('/:id', (req, res) => {
    res.json(alimentoService.editar(req.params.id, req.body));
  });

  router.delete('/:id', (req, res) => {
    alimentoService.excluir(req.params.id);
    res.status(204).end();
  });

  return router;
}

module.exports = { criarRotasAlimento };
