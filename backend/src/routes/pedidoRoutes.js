const express = require('express');
const router = express.Router();
const pedidoController = require('../controllers/pedidoController');
const { autenticar, autorizarPerfis } = require('../middlewares/authMiddleware');

router.get('/', autenticar, pedidoController.getPedidos);
router.get('/historico', autenticar, autorizarPerfis('GERENTE'), pedidoController.getResumoHistorico);
router.get('/historico/:data', autenticar, autorizarPerfis('GERENTE'), pedidoController.getHistoricoDoDia);
router.get('/:id', autenticar, pedidoController.getPedidoById);
router.post('/', autenticar, autorizarPerfis('ATENDENTE'), pedidoController.postPedido);
router.put('/:id/itens', autenticar, autorizarPerfis('ATENDENTE'), pedidoController.putAtualizarItens);
router.post('/mesa/:mesa/fechar', autenticar, autorizarPerfis('ATENDENTE'), pedidoController.postFecharComanda);
router.post('/finalizar-dia', autenticar, autorizarPerfis('GERENTE'), pedidoController.postFinalizarDia);
router.delete('/:id', autenticar, autorizarPerfis('ATENDENTE'), pedidoController.deleteCancelarPedido);
router.patch('/:id/avancar-status', autenticar, autorizarPerfis('COZINHEIRO', 'ATENDENTE'), pedidoController.patchAvancarStatus);

module.exports = router;
