const usuarioService = require('../services/usuarioService');

async function login(req, res) {
  try {
    const resultado = await usuarioService.autenticarUsuario(req.body);
    res.json(resultado);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function listar(req, res) {
  try {
    const usuarios = await usuarioService.listarUsuarios();
    res.json(usuarios);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function criar(req, res) {
  try {
    const criado = await usuarioService.criarUsuario(req.body);
    res.status(201).json(criado);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function atualizar(req, res) {
  try {
    const atualizado = await usuarioService.atualizarUsuario(req.params.id, req.body);
    res.json(atualizado);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function atualizarMeuPerfil(req, res) {
  try {
    const atualizado = await usuarioService.atualizarMeuPerfil(req.usuario.id, req.body);
    res.json(atualizado);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

module.exports = {
  login,
  listar,
  criar,
  atualizar,
  atualizarMeuPerfil
};
