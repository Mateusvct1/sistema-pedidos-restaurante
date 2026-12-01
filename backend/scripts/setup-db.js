/**
 * Cria o banco, as tabelas e os dados iniciais (Windows, Linux e Mac).
 * Uso, dentro de backend/:   npm run db:setup
 * Recriar do zero (APAGA os dados):   npm run db:setup -- --force
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

const forcar = process.argv.includes('--force');
const nomeBanco = process.env.DB_NAME || 'restaurante_pedidos';

function lerSql(nome) {
  return fs.readFileSync(path.resolve(__dirname, '..', 'database', nome), 'utf8');
}

async function main() {
  if (!/^[A-Za-z0-9_]+$/.test(nomeBanco)) {
    throw new Error('DB_NAME invalido: use apenas letras, numeros e _.');
  }

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  try {
    try {
      await conn.query(
        'CREATE DATABASE IF NOT EXISTS `' + nomeBanco + '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'
      );
    } catch (err) {
      console.warn('Aviso: nao foi possivel criar o banco (' + err.message + '). Tentando usar o que ja existe...');
    }

    await conn.query('USE `' + nomeBanco + '`');

    const [[{ total }]] = await conn.query(
      "SELECT COUNT(*) AS total FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'Usuario'"
    );

    if (total > 0 && !forcar) {
      console.log('O banco "' + nomeBanco + '" ja tem tabelas. Nada foi alterado.');
      console.log('Para recriar do zero (APAGA todos os dados): npm run db:setup -- --force');
      return;
    }

    console.log('Criando tabelas...');
    await conn.query(lerSql('schema.sql'));
    console.log('Inserindo dados iniciais...');
    await conn.query(lerSql('seed.sql'));
    console.log('Pronto! Banco "' + nomeBanco + '" criado.');
    console.log('Login do gerente: gerente@restaurante.com / 123456');
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  if (err.code === 'ECONNREFUSED') {
    console.error('Nao consegui conectar ao MySQL. Ele esta instalado e rodando? Confira DB_HOST e DB_PORT no backend/.env.');
  } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
    console.error('Usuario ou senha do MySQL incorretos. Confira DB_USER e DB_PASSWORD no backend/.env.');
  } else {
    console.error('Erro:', err.message);
  }
  process.exit(1);
});
