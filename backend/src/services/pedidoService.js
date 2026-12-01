const pool = require('../config/db');

const TRANSICOES_VALIDAS = {
  RECEBIDO: 'EM_PREPARO',
  EM_PREPARO: 'PRONTO',
  PRONTO: 'ENTREGUE'
};

function normalizarMesaSQL(mesa) {
  const limpo = String(mesa || '').trim();
  if (!limpo) return '';
  const match = limpo.match(/^(?:mesa\s*)?0*(\d+)$/i);
  if (match) {
    const num = parseInt(match[1], 10);
    if (num > 0) {
      return `Mesa ${String(num).padStart(2, '0')}`;
    }
  }
  return limpo.toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase());
}

async function validarEPrepararItens(conn, itens) {
  if (!Array.isArray(itens) || itens.length === 0) {
    const err = new Error('O pedido deve conter pelo menos um item.');
    err.statusCode = 400;
    throw err;
  }

  const itensValidados = [];
  for (const item of itens) {
    const produtoId = Number(item.produto_id);
    const quantidade = Number(item.quantidade);

    if (!produtoId || Number.isNaN(quantidade) || quantidade <= 0) {
      const err = new Error('Cada item deve ter produto_id válido e quantidade maior que zero.');
      err.statusCode = 400;
      throw err;
    }

    const [produtos] = await conn.query(
      'SELECT id, nome, preco, disponivel FROM Produto WHERE id = ? LIMIT 1',
      [produtoId]
    );

    if (produtos.length === 0) {
      const err = new Error(`Produto ${produtoId} não encontrado.`);
      err.statusCode = 404;
      throw err;
    }

    const produto = produtos[0];
    if (!produto.disponivel) {
      const err = new Error(`Produto "${produto.nome}" está indisponível no momento.`);
      err.statusCode = 400;
      throw err;
    }

    itensValidados.push({
      produto_id: produto.id,
      nome_produto: produto.nome,
      quantidade,
      preco_unitario: Number(produto.preco),
      observacao: item.observacao ? String(item.observacao).trim() : null
    });
  }

  return itensValidados;
}

async function criarPedido({ mesa, nome_cliente, itens }, usuarioId) {
  if (!mesa || !String(mesa).trim()) {
    const err = new Error('O campo mesa é obrigatório.');
    err.statusCode = 400;
    throw err;
  }

  const mesaNormalizada = normalizarMesaSQL(mesa);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const itensValidados = await validarEPrepararItens(conn, itens);

    // Número do dia: reinicia em 1 depois de "Finalizar dia" (pedidos arquivados não contam)
    const [[{ proximo }]] = await conn.query(
      `SELECT COALESCE(MAX(numero_dia), 0) + 1 AS proximo
         FROM Pedido
        WHERE arquivado_em IS NULL
        FOR UPDATE`
    );

    const [pedidoResult] = await conn.query(
      `INSERT INTO Pedido (numero_dia, mesa, nome_cliente, status, usuario_id)
       VALUES (?, ?, ?, 'RECEBIDO', ?)`,
      [proximo, mesaNormalizada, nome_cliente ? String(nome_cliente).trim() : null, usuarioId]
    );

    const pedidoId = pedidoResult.insertId;

    for (const item of itensValidados) {
      await conn.query(
        `INSERT INTO ItemPedido (pedido_id, produto_id, quantidade, preco_unitario, observacao)
         VALUES (?, ?, ?, ?, ?)`,
        [pedidoId, item.produto_id, item.quantidade, item.preco_unitario, item.observacao]
      );
    }

    await conn.commit();

    return buscarPedidoPorId(pedidoId);
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function atualizarItensPedido(id, { itens }) {
  const pedidoAtual = await buscarPedidoPorId(id);

  if (pedidoAtual.status === 'ENTREGUE') {
    const err = new Error('Não é possível alterar itens de um pedido já entregue.');
    err.statusCode = 400;
    throw err;
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const itensValidados = await validarEPrepararItens(conn, itens);

    await conn.query('DELETE FROM ItemPedido WHERE pedido_id = ?', [id]);

    for (const item of itensValidados) {
      await conn.query(
        `INSERT INTO ItemPedido (pedido_id, produto_id, quantidade, preco_unitario, observacao)
         VALUES (?, ?, ?, ?, ?)`,
        [id, item.produto_id, item.quantidade, item.preco_unitario, item.observacao]
      );
    }

    await conn.commit();

    return buscarPedidoPorId(id);
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function cancelarPedido(id) {
  const pedidoId = Number(id);
  if (!pedidoId) {
    const err = new Error('ID de pedido inválido.');
    err.statusCode = 400;
    throw err;
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [pedidos] = await conn.query(
      'SELECT id, status FROM Pedido WHERE id = ? LIMIT 1 FOR UPDATE',
      [pedidoId]
    );
    if (pedidos.length === 0) {
      const err = new Error('Pedido não encontrado.');
      err.statusCode = 404;
      throw err;
    }

    if (pedidos[0].status === 'ENTREGUE') {
      const err = new Error('Não é possível cancelar um pedido já entregue.');
      err.statusCode = 409;
      throw err;
    }

    await conn.query('DELETE FROM ItemPedido WHERE pedido_id = ?', [pedidoId]);
    await conn.query('DELETE FROM Pedido WHERE id = ?', [pedidoId]);

    await conn.commit();
    return { cancelado: true, id: pedidoId };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function fecharComandaMesa(mesaParam) {
  const mesaDecodificada = decodeURIComponent(String(mesaParam || '')).trim();
  if (!mesaDecodificada) {
    const err = new Error('Mesa inválida.');
    err.statusCode = 400;
    throw err;
  }

  const alvoNormalizado = normalizarMesaSQL(mesaDecodificada).toLowerCase();
  const alvoBruto = mesaDecodificada.toLowerCase();

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [abertos] = await conn.query(
      'SELECT id, mesa, status FROM Pedido WHERE fechado_em IS NULL'
    );
    const daMesa = abertos.filter((p) => {
      const pBruto = String(p.mesa || '').trim().toLowerCase();
      const pNorm = normalizarMesaSQL(p.mesa).toLowerCase();
      return pBruto === alvoBruto || pNorm === alvoNormalizado;
    });

    if (daMesa.length === 0) {
      const err = new Error('Não há comanda aberta para esta mesa.');
      err.statusCode = 404;
      throw err;
    }

    if (daMesa.some((p) => p.status !== 'ENTREGUE')) {
      const err = new Error('Há pedidos em andamento nesta mesa. Entregue ou cancele antes de fechar a comanda.');
      err.statusCode = 409;
      throw err;
    }

    const ids = daMesa.map((p) => p.id);
    const [atualizacao] = await conn.query(
      `UPDATE Pedido SET fechado_em = NOW()
       WHERE id IN (?) AND status = 'ENTREGUE' AND fechado_em IS NULL`,
      [ids]
    );

    if (atualizacao.affectedRows !== ids.length) {
      const err = new Error('Os pedidos desta mesa mudaram durante o fechamento. Atualize e tente novamente.');
      err.statusCode = 409;
      throw err;
    }

    await conn.commit();
    return {
      fechada: true,
      mesa: normalizarMesaSQL(mesaDecodificada),
      pedidosFechados: ids.length
    };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function finalizarDia() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [abertos] = await conn.query(
      'SELECT id, status FROM Pedido WHERE arquivado_em IS NULL FOR UPDATE'
    );

    if (abertos.length === 0) {
      const err = new Error('Não há pedidos para finalizar.');
      err.statusCode = 404;
      throw err;
    }

    const emAndamento = abertos.filter((p) => p.status !== 'ENTREGUE').length;
    if (emAndamento > 0) {
      const err = new Error(
        `Há ${emAndamento} pedido(s) em andamento. Entregue ou cancele antes de finalizar o dia.`
      );
      err.statusCode = 409;
      throw err;
    }

    const ids = abertos.map((p) => p.id);

    const [[{ totalVendas }]] = await conn.query(
      `SELECT COALESCE(SUM(preco_unitario * quantidade), 0) AS totalVendas
       FROM ItemPedido WHERE pedido_id IN (?)`,
      [ids]
    );

    await conn.query(
      `UPDATE Pedido
       SET arquivado_em = NOW(), fechado_em = COALESCE(fechado_em, NOW())
       WHERE id IN (?)`,
      [ids]
    );

    await conn.commit();
    return { pedidosArquivados: ids.length, totalVendas: Number(totalVendas) };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function listarPedidos(statusFiltro) {
  let sql = `
    SELECT
      p.id,
      p.mesa,
      p.nome_cliente,
      p.status,
      p.data_hora,
      p.data_hora_preparo,
      p.data_hora_pronto,
      p.numero_dia,
      p.data_hora_entrega,
      p.fechado_em,
      p.usuario_id,
      u.nome AS responsavel_nome
    FROM Pedido p
    INNER JOIN Usuario u ON u.id = p.usuario_id
    WHERE p.arquivado_em IS NULL
  `;
  const params = [];

  if (statusFiltro) {
    sql += ' AND p.status = ?';
    params.push(String(statusFiltro).toUpperCase());
  }

  sql += ' ORDER BY p.data_hora ASC, p.id ASC';

  const [pedidos] = await pool.query(sql, params);
  if (pedidos.length === 0) return [];

  const ids = pedidos.map((p) => p.id);
  const [itens] = await pool.query(
    `SELECT
      ip.id,
      ip.pedido_id,
      ip.produto_id,
      pr.nome AS produto_nome,
      ip.quantidade,
      ip.preco_unitario,
      ip.observacao
     FROM ItemPedido ip
     INNER JOIN Produto pr ON pr.id = ip.produto_id
     WHERE ip.pedido_id IN (?)
     ORDER BY ip.id ASC`,
    [ids]
  );

  const itensPorPedido = new Map();
  for (const item of itens) {
    if (!itensPorPedido.has(item.pedido_id)) {
      itensPorPedido.set(item.pedido_id, []);
    }
    itensPorPedido.get(item.pedido_id).push(item);
  }

  return pedidos.map((pedido) => {
    const listaItens = itensPorPedido.get(pedido.id) || [];
    const total = listaItens.reduce(
      (acc, it) => acc + Number(it.preco_unitario) * Number(it.quantidade),
      0
    );
    return {
      ...pedido,
      total: Number(total.toFixed(2)),
      itens: listaItens
    };
  });
}

async function buscarPedidoPorId(id) {
  const [pedidos] = await pool.query(
    `SELECT
      p.id,
      p.mesa,
      p.nome_cliente,
      p.status,
      p.data_hora,
      p.data_hora_preparo,
      p.data_hora_pronto,
      p.numero_dia,
      p.data_hora_entrega,
      p.fechado_em,
      p.usuario_id,
      u.nome AS responsavel_nome
     FROM Pedido p
     INNER JOIN Usuario u ON u.id = p.usuario_id
     WHERE p.id = ?
     LIMIT 1`,
    [id]
  );

  if (pedidos.length === 0) {
    const err = new Error('Pedido não encontrado.');
    err.statusCode = 404;
    throw err;
  }

  const [itens] = await pool.query(
    `SELECT
      ip.id,
      ip.pedido_id,
      ip.produto_id,
      pr.nome AS produto_nome,
      ip.quantidade,
      ip.preco_unitario,
      ip.observacao
     FROM ItemPedido ip
     INNER JOIN Produto pr ON pr.id = ip.produto_id
     WHERE ip.pedido_id = ?
     ORDER BY ip.id ASC`,
    [id]
  );

  const total = itens.reduce(
    (acc, it) => acc + Number(it.preco_unitario) * Number(it.quantidade),
    0
  );

  return {
    ...pedidos[0],
    total: Number(total.toFixed(2)),
    itens
  };
}

async function avancarStatusPedido(id, perfilUsuario) {
  const pedido = await buscarPedidoPorId(id);
  const proximoStatus = TRANSICOES_VALIDAS[pedido.status];

  if (!proximoStatus) {
    const err = new Error(`Pedido já se encontra no estado final (${pedido.status}) e não pode avançar.`);
    err.statusCode = 400;
    throw err;
  }

  if (perfilUsuario === 'COZINHEIRO' && !['EM_PREPARO', 'PRONTO'].includes(proximoStatus)) {
    const err = new Error('Cozinheiro só pode mover pedidos para EM_PREPARO ou PRONTO.');
    err.statusCode = 403;
    throw err;
  }

  if (perfilUsuario === 'ATENDENTE' && proximoStatus !== 'ENTREGUE') {
    const err = new Error('Atendente só pode marcar pedidos PRONTOS como ENTREGUE.');
    err.statusCode = 403;
    throw err;
  }

  let colunaTimestamp = null;
  if (proximoStatus === 'EM_PREPARO') colunaTimestamp = 'data_hora_preparo';
  if (proximoStatus === 'PRONTO') colunaTimestamp = 'data_hora_pronto';
  if (proximoStatus === 'ENTREGUE') colunaTimestamp = 'data_hora_entrega';

  const [resultado] = await pool.query(
    `UPDATE Pedido
     SET status = ?, ${colunaTimestamp} = NOW()
     WHERE id = ? AND status = ?`,
    [proximoStatus, id, pedido.status]
  );

  if (resultado.affectedRows === 0) {
    const err = new Error('O status deste pedido já foi alterado. Atualize a lista e tente novamente.');
    err.statusCode = 409;
    throw err;
  }

  return buscarPedidoPorId(id);
}

async function resumoHistorico() {
  const [linhas] = await pool.query(
    `SELECT DATE_FORMAT(p.arquivado_em, '%Y-%m-%d') AS dia,
            COUNT(DISTINCT p.id) AS total_pedidos,
            COALESCE(SUM(i.quantidade * i.preco_unitario), 0) AS total_vendido
       FROM Pedido p
       LEFT JOIN ItemPedido i ON i.pedido_id = p.id
      WHERE p.arquivado_em IS NOT NULL
      GROUP BY dia
      ORDER BY dia DESC
      LIMIT 90`
  );

  return linhas.map((l) => ({
    dia: l.dia,
    total_pedidos: Number(l.total_pedidos),
    total_vendido: Number(l.total_vendido)
  }));
}

async function historicoDoDia(dia) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dia))) {
    const err = new Error('Data inválida. Use o formato AAAA-MM-DD.');
    err.statusCode = 400;
    throw err;
  }

  const [pedidos] = await pool.query(
    `SELECT p.id, p.numero_dia, p.mesa, p.nome_cliente, p.status, p.arquivado_em
       FROM Pedido p
      WHERE DATE_FORMAT(p.arquivado_em, '%Y-%m-%d') = ?
      ORDER BY p.id`,
    [dia]
  );

  if (pedidos.length === 0) return [];

  const ids = pedidos.map((p) => p.id);
  const [itens] = await pool.query(
    `SELECT i.pedido_id, i.quantidade, i.preco_unitario, i.observacao, pr.nome AS produto_nome
       FROM ItemPedido i
       JOIN Produto pr ON pr.id = i.produto_id
      WHERE i.pedido_id IN (?)
      ORDER BY i.id`,
    [ids]
  );

  return pedidos.map((p) => {
    const itensPedido = itens
      .filter((i) => i.pedido_id === p.id)
      .map((i) => ({
        produto_nome: i.produto_nome,
        quantidade: Number(i.quantidade),
        preco_unitario: Number(i.preco_unitario),
        observacao: i.observacao
      }));
    const total = itensPedido.reduce((soma, i) => soma + i.quantidade * i.preco_unitario, 0);
    return { ...p, itens: itensPedido, total };
  });
}

module.exports = {
  criarPedido,
  atualizarItensPedido,
  cancelarPedido,
  fecharComandaMesa,
  finalizarDia,
  listarPedidos,
  buscarPedidoPorId,
  avancarStatusPedido,
  resumoHistorico,
  historicoDoDia
};
