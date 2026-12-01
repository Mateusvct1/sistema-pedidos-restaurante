const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const PERFIS_VALIDOS = ['GERENTE', 'ATENDENTE', 'COZINHEIRO'];
const SENHA_MIN = 6;
const SENHA_MAX = 72; // limite do bcrypt

function validarSenha(senha) {
  const tamanho = String(senha).length;
  if (tamanho < SENHA_MIN || tamanho > SENHA_MAX) {
    const err = new Error(`A senha deve ter entre ${SENHA_MIN} e ${SENHA_MAX} caracteres.`);
    err.statusCode = 400;
    throw err;
  }
}

async function autenticarUsuario({ email, senha }) {
  if (!email || !senha) {
    const err = new Error('E-mail e senha são obrigatórios.');
    err.statusCode = 400;
    throw err;
  }

  const [rows] = await pool.query(
    'SELECT id, nome, email, senha, perfil, ativo FROM Usuario WHERE email = ? LIMIT 1',
    [String(email).trim().toLowerCase()]
  );

  if (rows.length === 0) {
    const err = new Error('E-mail ou senha inválidos.');
    err.statusCode = 401;
    throw err;
  }

  const usuario = rows[0];

  if (!usuario.ativo) {
    const err = new Error('Usuário desativado. Procure o gerente.');
    err.statusCode = 403;
    throw err;
  }

  const senhaConfere = await bcrypt.compare(senha, usuario.senha);
  if (!senhaConfere) {
    const err = new Error('E-mail ou senha inválidos.');
    err.statusCode = 401;
    throw err;
  }

  const token = jwt.sign(
    { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil },
    process.env.JWT_SECRET,
    { expiresIn: '12h' }
  );

  return {
    token,
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil,
      ativo: Boolean(usuario.ativo)
    }
  };
}

async function listarUsuarios() {
  const [rows] = await pool.query(
    'SELECT id, nome, email, perfil, ativo FROM Usuario ORDER BY id ASC'
  );
  return rows.map((u) => ({ ...u, ativo: Boolean(u.ativo) }));
}

async function criarUsuario({ nome, email, senha, perfil }) {
  if (!nome || !email || !senha || !perfil) {
    const err = new Error('Nome, e-mail, senha e perfil são obrigatórios.');
    err.statusCode = 400;
    throw err;
  }

  const perfilUpper = String(perfil).toUpperCase();
  if (!PERFIS_VALIDOS.includes(perfilUpper)) {
    const err = new Error('Perfil inválido. Use GERENTE, ATENDENTE ou COZINHEIRO.');
    err.statusCode = 400;
    throw err;
  }

  const emailNormalizado = String(email).trim().toLowerCase();
  const [existente] = await pool.query('SELECT id FROM Usuario WHERE email = ? LIMIT 1', [emailNormalizado]);
  if (existente.length > 0) {
    const err = new Error('Este e-mail já está em uso.');
    err.statusCode = 409;
    throw err;
  }

  validarSenha(senha);
  const senhaHash = await bcrypt.hash(senha, 10);
  const [result] = await pool.query(
    'INSERT INTO Usuario (nome, email, senha, perfil, ativo) VALUES (?, ?, ?, ?, TRUE)',
    [String(nome).trim(), emailNormalizado, senhaHash, perfilUpper]
  );

  return {
    id: result.insertId,
    nome: String(nome).trim(),
    email: emailNormalizado,
    perfil: perfilUpper,
    ativo: true
  };
}

async function atualizarUsuario(id, { nome, email, senha, perfil, ativo }) {
  const [rows] = await pool.query('SELECT * FROM Usuario WHERE id = ?', [id]);
  if (rows.length === 0) {
    const err = new Error('Usuário não encontrado.');
    err.statusCode = 404;
    throw err;
  }

  const atual = rows[0];
  const novoNome = nome !== undefined ? String(nome).trim() : atual.nome;
  const novoEmail = email !== undefined ? String(email).trim().toLowerCase() : atual.email;
  const novoPerfil = perfil !== undefined ? String(perfil).toUpperCase() : atual.perfil;
  const novoAtivo = ativo !== undefined ? Boolean(ativo) : Boolean(atual.ativo);

  if (!PERFIS_VALIDOS.includes(novoPerfil)) {
    const err = new Error('Perfil inválido.');
    err.statusCode = 400;
    throw err;
  }

  const [duplicado] = await pool.query(
    'SELECT id FROM Usuario WHERE email = ? AND id <> ? LIMIT 1',
    [novoEmail, id]
  );
  if (duplicado.length > 0) {
    const err = new Error('Este e-mail já está em uso por outro usuário.');
    err.statusCode = 409;
    throw err;
  }

  let novaSenhaHash = atual.senha;
  if (senha) {
    validarSenha(senha);
    novaSenhaHash = await bcrypt.hash(senha, 10);
  }

  await pool.query(
    'UPDATE Usuario SET nome = ?, email = ?, senha = ?, perfil = ?, ativo = ? WHERE id = ?',
    [novoNome, novoEmail, novaSenhaHash, novoPerfil, novoAtivo, id]
  );

  return {
    id: Number(id),
    nome: novoNome,
    email: novoEmail,
    perfil: novoPerfil,
    ativo: novoAtivo
  };
}

async function atualizarMeuPerfil(usuarioId, { nome, email, senha }) {
  if (!nome || !String(nome).trim() || !email || !String(email).trim()) {
    const err = new Error('Nome e e-mail são obrigatórios.');
    err.statusCode = 400;
    throw err;
  }

  const [rows] = await pool.query('SELECT * FROM Usuario WHERE id = ?', [usuarioId]);
  if (rows.length === 0) {
    const err = new Error('Usuário não encontrado.');
    err.statusCode = 404;
    throw err;
  }

  const atual = rows[0];
  const novoNome = String(nome).trim();
  const novoEmail = String(email).trim().toLowerCase();

  const [duplicado] = await pool.query(
    'SELECT id FROM Usuario WHERE email = ? AND id <> ? LIMIT 1',
    [novoEmail, usuarioId]
  );
  if (duplicado.length > 0) {
    const err = new Error('Este e-mail já está em uso por outro usuário.');
    err.statusCode = 409;
    throw err;
  }

  let novaSenhaHash = atual.senha;
  if (senha && String(senha).trim().length > 0) {
    validarSenha(String(senha).trim());
    novaSenhaHash = await bcrypt.hash(String(senha).trim(), 10);
  }

  await pool.query(
    'UPDATE Usuario SET nome = ?, email = ?, senha = ? WHERE id = ?',
    [novoNome, novoEmail, novaSenhaHash, usuarioId]
  );

  return {
    id: Number(usuarioId),
    nome: novoNome,
    email: novoEmail,
    perfil: atual.perfil,
    ativo: Boolean(atual.ativo)
  };
}

module.exports = {
  autenticarUsuario,
  listarUsuarios,
  criarUsuario,
  atualizarUsuario,
  atualizarMeuPerfil
};
