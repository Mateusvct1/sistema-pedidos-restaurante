# Sistema de Gerenciamento de Pedidos para Restaurante

Projeto da disciplina PEX0162 - Engenharia de Software (UFERSA, Campus Pau dos Ferros), 2026.

## 1. Objetivo do sistema

Centralizar e digitalizar o registro dos pedidos de um restaurante, eliminando o papel e dando a toda a equipe (salão, cozinha e gerência) visibilidade, em tempo real, do status de cada pedido.

## 2. Descrição do problema

O restaurante registra os pedidos em papel ou depende da memória dos funcionários. Isso causa três problemas: pratos entregues na mesa errada, atrasos no atendimento e dificuldade de saber quais pedidos já estão prontos e quais ainda estão em preparo. O sistema resolve isso com um fluxo único de pedidos, compartilhado entre atendente, cozinheiro e gerente.

## 3. Principais funcionalidades

**Perfis e permissões**

- **Cliente (sem login):** consulta o cardápio.
- **Atendente:** registra pedidos, edita itens, cancela pedidos que ainda não foram entregues, fecha a comanda da mesa e marca pedidos prontos como entregues.
- **Cozinheiro:** inicia o preparo e marca pedidos como prontos.
- **Gerente:** gerencia produtos e usuários, acompanha os pedidos, finaliza o dia e consulta o histórico.

**Fluxo do pedido**

1. O atendente registra o pedido da mesa. O pedido recebe um **número do dia** (nº 1, 2, 3...) e entra como `RECEBIDO`.
2. A cozinha avança o pedido: `RECEBIDO` → `EM_PREPARO` → `PRONTO`.
3. O atendente marca como `ENTREGUE` e, quando a mesa pagar, fecha a comanda.
4. Ao fim do expediente, o gerente usa **Finalizar dia**: os pedidos entregues são **arquivados** (não são apagados) e saem da lista. A numeração recomeça em 1 no dia seguinte.

**Outras funcionalidades**

- Cadastro, edição, exclusão e disponibilidade de produtos (cardápio público para o cliente).
- Gestão de usuários (cadastro, edição e desativação) com login por perfil.
- Comandas agrupadas por mesa, com total e horário.
- Aba **Histórico** (gerente): dias finalizados, quantidade de pedidos e total vendido, com o detalhe de cada dia.

**Regras de negócio importantes**

- O status segue sempre a ordem Recebido, Em preparo, Pronto e Entregue, sem pular etapas nem retroceder.
- Pedidos entregues não podem ser cancelados, e o dia não pode ser finalizado com pedidos em andamento.
- O preço de cada item fica gravado no pedido no momento do registro.
- Um produto vinculado a um pedido em andamento não pode ser excluído.

## 4. Tecnologias utilizadas

| Camada | Tecnologia |
|---|---|
| Front-end | React 19 e Vite |
| Back-end | Node.js e Express |
| Banco de dados | MySQL 8 |
| Autenticação e segurança | JWT, bcrypt, helmet, CORS restrito e limite de tentativas de login |
| Execução | Docker e Docker Compose |
| Versionamento | Git e GitHub |

## 5. Estrutura do projeto

    backend/
      database/    schema.sql e seed.sql
      scripts/     setup-db.js (cria o banco, as tabelas e os dados iniciais)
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
    docker/
      initdb/      scripts SQL que criam o banco no Docker
    docker-compose.yml

## 6. Instruções de execução

Precisa só do **Docker Desktop**. Não precisa instalar Node nem MySQL.

    git clone https://github.com/Mateusvct1/sistema-pedidos-restaurante.git
    cd sistema-pedidos-restaurante
    docker compose up --build

Quando terminar de subir, acesse `http://localhost:5173`. A API fica em `http://localhost:3001`.

- Na primeira vez o banco é criado com os arquivos da pasta `docker/initdb` (gerente e produtos de exemplo). Para usar um banco com dados próprios, copie o dump para `docker/initdb/99-banco_completo.sql` antes do primeiro `docker compose up` (veja `docker/initdb/LEIA-ME.txt`).
- Os dados ficam guardados entre uma execução e outra. Para apagar tudo e recriar o banco: `docker compose down -v`.
- Para parar: `Ctrl+C` (ou `docker compose down`). Para subir de novo, sem reconstruir: `docker compose up`.
- As portas 3001 e 5173 precisam estar livres.
- A senha do banco e o `JWT_SECRET` do `docker-compose.yml` são valores de desenvolvimento, para demonstração.

**Primeiro acesso**

- E-mail: `gerente@restaurante.com`
- Senha: `123456`

Troque a senha em **Meu perfil** após entrar. Com o gerente, crie usuários atendente e cozinheiro na aba **Usuários**.

## 7. Link do protótipo

O protótipo navegável é o próprio sistema funcionando (MVP). Para navegar nele, siga as instruções de execução da seção 6: [https://github.com/Mateusvct1/sistema-pedidos-restaurante](https://github.com/Mateusvct1/sistema-pedidos-restaurante).

## 8. Integrantes da equipe

- Mateus Victor da Cunha Tomás: desenvolvimento, testes e documentação

<!-- PREENCHER: demais integrantes, conforme combinado com a professora -->

## 9. Status atual do desenvolvimento

MVP funcional. Estão implementados: login por perfil, gestão de produtos e usuários, cardápio público, registro, edição e cancelamento de pedidos, fluxo de status entre salão e cozinha, comandas por mesa, finalizar dia e histórico para o gerente.

Fora do escopo desta versão (conforme o documento de requisitos): pagamento online, controle de estoque, emissão de nota fiscal e aplicativo móvel nativo. Os testes realizados até agora foram manuais (navegador, API e conferência no banco); não há suíte de testes automatizados.
