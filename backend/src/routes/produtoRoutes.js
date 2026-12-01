const express = require('express');
const router = express.Router();
const produtoController = require('../controllers/produtoController');
const { autenticar, autorizarPerfis } = require('../middlewares/authMiddleware');

// UC05 - Consultar cardápio (público, sem login)
router.get('/cardapio', produtoController.getCardapio);

// Listar todos: qualquer funcionário logado (atendente precisa para montar pedidos)
router.get('/', autenticar, produtoController.getTodos);

// UC01 - Gestão de produtos: somente GERENTE
router.post('/', autenticar, autorizarPerfis('GERENTE'), produtoController.postProduto);
router.put('/:id', autenticar, autorizarPerfis('GERENTE'), produtoController.putProduto);
router.delete('/:id', autenticar, autorizarPerfis('GERENTE'), produtoController.deleteProduto);

module.exports = router;
