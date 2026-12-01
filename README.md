# Sistema de Gerenciamento de Pedidos para Restaurante

Aplicação para gerenciamento de cardápio, usuários (com perfis `GERENTE`, `ATENDENTE` e `COZINHEIRO`) e fluxo de pedidos, construída com Node.js, Express, MySQL e React (Vite).

## Perfis e permissões

- **Cliente (sem login):** consulta o cardápio.
- **Atendente:** registra pedidos, edita itens, cancela pedidos que ainda não foram entregues, fecha a comanda da mesa e marca pedidos prontos como entregues.
- **Cozinheiro:** inicia o preparo e marca pedidos como prontos.
- **Gerente:** gerencia produtos e usuários, acompanha os pedidos e finaliza o dia.

## Fluxo do dia

1. O atendente registra o pedido da mesa. O pedido recebe um **número do dia** (nº 1, 2, 3...) e entra como `RECEBIDO`.
2. A cozinha avança o pedido: `RECEBIDO` → `EM_PREPARO` → `PRONTO`.
3. O atendente marca como `ENTREGUE` e, quando a mesa pagar, fecha a comanda.
4. Ao fim do expediente, o gerente usa **Finalizar dia**. Os pedidos entregues são **arquivados** (não são apagados, o histórico de vendas fica no banco) e saem da lista. A numeração recomeça em 1 no dia seguinte.

Regras importantes:

- Não é possível finalizar o dia com pedidos em andamento: entregue ou cancele antes.
- Pedidos já entregues não podem ser cancelados.
- A aba **Histórico** (somente gerente) mostra os dias finalizados, a quantidade de pedidos e o total vendido, com o detalhe dos pedidos de cada dia.
- O número do dia é só para exibição. Internamente cada pedido continua com um `id` único.

## Rodar com Docker (o jeito mais rápido)

Precisa só do **Docker Desktop**. Não precisa instalar Node nem MySQL.

    docker compose up --build

Quando terminar de subir, acesse `http://localhost:5173` (login: `gerente@restaurante.com` / `123456`). A API fica em `http://localhost:3001`.

- Na primeira vez o banco é criado com os arquivos da pasta `docker/initdb`. Para usar um banco com dados próprios, copie o dump para `docker/initdb/99-banco_completo.sql` antes do primeiro `docker compose up` (veja `docker/initdb/LEIA-ME.txt`).
- Os dados ficam guardados entre uma execução e outra. Para apagar tudo e recriar o banco: `docker compose down -v`.
- Para parar: `Ctrl+C` (ou `docker compose down`). Para subir de novo, sem reconstruir: `docker compose up`.
- As portas 3001 e 5173 precisam estar livres (feche o `npm run dev`, se estiver rodando).

## Rodar sem Docker (modo desenvolvimento)

Alternativa ao Docker, útil para editar o código. Neste modo é preciso instalar:

- Git
- Node.js (versão LTS, incluindo `npm`)
- MySQL Server em execução

### Passo a passo (sem Docker)

### 1. Clonar o projeto

    git clone https://github.com/Mateusvct1/sistema-pedidos-restaurante.git
    cd restaurante-pedidos

### 2. Criar o banco de dados

O banco é criado pelo script do projeto, no passo 3 (`npm run db:setup`), depois de configurar o `.env` e instalar as dependências. Ele funciona igual em Windows, Linux e Mac. Se preferir criar manualmente (precisa do comando `mysql` no terminal):

    mysql -u root -p -e "CREATE DATABASE restaurante_pedidos;"
    mysql -u root -p restaurante_pedidos < backend/database/schema.sql
    mysql -u root -p restaurante_pedidos < backend/database/seed.sql

O `seed.sql` cria o usuário gerente inicial e alguns produtos de exemplo.

### 3. Configurar e iniciar o back-end

    cd backend
    cp .env.example .env

Edite o `.env` e preencha `DB_USER`, `DB_PASSWORD` e `JWT_SECRET`. O servidor **não inicia** sem o `JWT_SECRET`. Para gerar um valor seguro:

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

Depois:

    npm install
    npm run db:setup
    npm run dev

O `db:setup` cria o banco, as tabelas e os dados iniciais. Se o banco já tiver tabelas, nada é apagado. Para recriar do zero (apaga os dados), use `npm run db:setup -- --force`.

O servidor sobe em `http://localhost:3001`. Para conferir a conexão com o banco, acesse `http://localhost:3001/health`.

### 4. Iniciar o front-end

Em outro terminal:

    cd frontend
    npm install
    npm run dev

Acesse o endereço mostrado no terminal (normalmente `http://localhost:5173`).

Se o back-end rodar em outro endereço ou porta, copie `frontend/.env.example` para `frontend/.env` e ajuste a variável `VITE_API_URL`.

Se o front-end rodar em outro endereço ou porta, ajuste `CORS_ORIGIN` no `backend/.env` (várias origens separadas por vírgula). O padrão é `http://localhost:5173`.

## Primeiro acesso

- E-mail: `gerente@restaurante.com`
- Senha: `123456`

Troque a senha em **Meu perfil** após entrar. Com o gerente, crie usuários atendente e cozinheiro na aba **Usuários**.

## Estrutura do projeto

    backend/
      database/    schema.sql e seed.sql
      src/
        config/        conexão com o MySQL
        controllers/   camada HTTP
        middlewares/   autenticação e autorização por perfil
        routes/        rotas da API
        services/      regras de negócio e acesso ao banco
    frontend/
      src/
        components/    telas da aplicação
        models/        classes de domínio (Usuario, Pedido, Produto, ItemPedido)
        services/      cliente HTTP da API
        utils/         funções utilitárias
