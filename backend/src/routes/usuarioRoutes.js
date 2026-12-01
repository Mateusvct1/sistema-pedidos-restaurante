const express = require('express');
const router = express.Router();
const usuarioController = require('../controllers/usuarioController');
const { autenticar, autorizarPerfis } = require('../middlewares/authMiddleware');

// UC08 - Autenticar usuário (RF09)
router.post('/login', usuarioController.login);

// Atualizar próprio perfil (qualquer usuário autenticado)
router.put('/perfil', autenticar, usuarioController.atualizarMeuPerfil);

// UC07 - Gerenciar usuários: somente GERENTE (RF10, RN08)
router.get('/', autenticar, autorizarPerfis('GERENTE'), usuarioController.listar);
router.post('/', autenticar, autorizarPerfis('GERENTE'), usuarioController.criar);
router.put('/:id', autenticar, autorizarPerfis('GERENTE'), usuarioController.atualizar);

module.exports = router;
