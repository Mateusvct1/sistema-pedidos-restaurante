const pedidoService = require('../services/pedidoService');

async function postPedido(req, res) {
  try {
    const criado = await pedidoService.criarPedido(req.body, req.usuario.id);
    res.status(201).json(criado);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function getPedidos(req, res) {
  try {
    const { status } = req.query;
    const lista = await pedidoService.listarPedidos(status);
    res.json(lista);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function getPedidoById(req, res) {
  try {
    const pedido = await pedidoService.buscarPedidoPorId(req.params.id);
    res.json(pedido);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function putAtualizarItens(req, res) {
  try {
    const atualizado = await pedidoService.atualizarItensPedido(req.params.id, req.body);
    res.json(atualizado);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function deleteCancelarPedido(req, res) {
  try {
    const resultado = await pedidoService.cancelarPedido(req.params.id);
    res.json(resultado);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function postFecharComanda(req, res) {
  try {
    const resultado = await pedidoService.fecharComandaMesa(req.params.mesa);
    res.json(resultado);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function postFinalizarDia(req, res) {
  try {
    const resultado = await pedidoService.finalizarDia();
    res.json(resultado);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function patchAvancarStatus(req, res) {
  try {
    const atualizado = await pedidoService.avancarStatusPedido(req.params.id, req.usuario.perfil);
    res.json(atualizado);
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function getResumoHistorico(req, res) {
  try {
    res.json(await pedidoService.resumoHistorico());
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

async function getHistoricoDoDia(req, res) {
  try {
    res.json(await pedidoService.historicoDoDia(req.params.data));
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

module.exports = {
  postPedido,
  getPedidos,
  getPedidoById,
  putAtualizarItens,
  deleteCancelarPedido,
  postFecharComanda,
  postFinalizarDia,
  patchAvancarStatus,
  getResumoHistorico,
  getHistoricoDoDia
};
