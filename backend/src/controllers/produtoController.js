const produtoService = require('../services/produtoService');

async function getCardapio(req, res) {
  try {
    const { categoria } = req.query;
    const produtos = await produtoService.listarCardapio(categoria);
    res.json(produtos);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function getTodos(req, res) {
  try {
    const produtos = await produtoService.listarTodosProdutos();
    res.json(produtos);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function postProduto(req, res) {
  try {
    const criado = await produtoService.criarProduto(req.body);
    res.status(201).json(criado);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function putProduto(req, res) {
  try {
    const atualizado = await produtoService.atualizarProduto(req.params.id, req.body);
    res.json(atualizado);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function deleteProduto(req, res) {
  try {
    await produtoService.excluirProduto(req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

module.exports = {
  getCardapio,
  getTodos,
  postProduto,
  putProduto,
  deleteProduto
};
