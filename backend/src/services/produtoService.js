const pool = require('../config/db');

async function listarCardapio(categoria) {
  let sql = `
    SELECT id, nome, preco, descricao, categoria, disponivel
    FROM Produto
    WHERE disponivel = TRUE
  `;
  const params = [];

  if (categoria) {
    sql += ' AND categoria = ?';
    params.push(categoria);
  }

  sql += ' ORDER BY categoria ASC, nome ASC';
  const [rows] = await pool.query(sql, params);
  return rows;
}

async function listarTodosProdutos() {
  const [rows] = await pool.query(
    'SELECT id, nome, preco, descricao, categoria, disponivel FROM Produto ORDER BY id DESC'
  );
  return rows;
}

async function criarProduto({ nome, preco, descricao, categoria, disponivel = true }) {
  if (!nome || !String(nome).trim()) {
    const err = new Error('O campo nome é obrigatório.');
    err.statusCode = 400;
    throw err;
  }
  const precoNum = Number(preco);
  if (Number.isNaN(precoNum) || precoNum <= 0) {
    const err = new Error('O campo preço deve ser um valor maior que zero.');
    err.statusCode = 400;
    throw err;
  }
  if (!categoria || !String(categoria).trim()) {
    const err = new Error('O campo categoria é obrigatório.');
    err.statusCode = 400;
    throw err;
  }

  const [result] = await pool.query(
    `INSERT INTO Produto (nome, preco, descricao, categoria, disponivel)
     VALUES (?, ?, ?, ?, ?)`,
    [String(nome).trim(), precoNum, descricao || null, String(categoria).trim(), Boolean(disponivel)]
  );

  return {
    id: result.insertId,
    nome: String(nome).trim(),
    preco: precoNum,
    descricao: descricao || null,
    categoria: String(categoria).trim(),
    disponivel: Boolean(disponivel)
  };
}

async function atualizarProduto(id, { nome, preco, descricao, categoria, disponivel }) {
  const [existing] = await pool.query('SELECT * FROM Produto WHERE id = ?', [id]);
  if (existing.length === 0) {
    const err = new Error('Produto não encontrado.');
    err.statusCode = 404;
    throw err;
  }

  const atual = existing[0];
  const novoNome = nome !== undefined ? String(nome).trim() : atual.nome;
  const novoPreco = preco !== undefined ? Number(preco) : Number(atual.preco);
  const novaDescricao = descricao !== undefined ? descricao : atual.descricao;
  const novaCategoria = categoria !== undefined ? String(categoria).trim() : atual.categoria;
  const novaDisponibilidade = disponivel !== undefined ? Boolean(disponivel) : Boolean(atual.disponivel);

  if (!novoNome || Number.isNaN(novoPreco) || novoPreco <= 0 || !novaCategoria) {
    const err = new Error('Dados inválidos para atualização do produto.');
    err.statusCode = 400;
    throw err;
  }

  // RN07: alterar o preço do produto não altera pedidos já registrados (preco_unitario fica em ItemPedido)
  await pool.query(
    `UPDATE Produto
     SET nome = ?, preco = ?, descricao = ?, categoria = ?, disponivel = ?
     WHERE id = ?`,
    [novoNome, novoPreco, novaDescricao, novaCategoria, novaDisponibilidade, id]
  );

  return {
    id: Number(id),
    nome: novoNome,
    preco: novoPreco,
    descricao: novaDescricao,
    categoria: novaCategoria,
    disponivel: novaDisponibilidade
  };
}

async function excluirProduto(id) {
  const [existing] = await pool.query('SELECT id FROM Produto WHERE id = ?', [id]);
  if (existing.length === 0) {
    const err = new Error('Produto não encontrado.');
    err.statusCode = 404;
    throw err;
  }

  // RN03: não excluir produto vinculado a pedido em andamento (status diferente de ENTREGUE)
  const [emAndamento] = await pool.query(
    `SELECT ip.id
     FROM ItemPedido ip
     INNER JOIN Pedido p ON p.id = ip.pedido_id
     WHERE ip.produto_id = ? AND p.status <> 'ENTREGUE'
     LIMIT 1`,
    [id]
  );

  if (emAndamento.length > 0) {
    const err = new Error('Produto não pode ser excluído pois está vinculado a um pedido em andamento.');
    err.statusCode = 409;
    throw err;
  }

  try {
    await pool.query('DELETE FROM Produto WHERE id = ?', [id]);
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      const err = new Error('Produto possui histórico de pedidos e não pode ser excluído.');
      err.statusCode = 409;
      throw err;
    }
    throw error;
  }
}

module.exports = {
  listarCardapio,
  listarTodosProdutos,
  criarProduto,
  atualizarProduto,
  excluirProduto
};
