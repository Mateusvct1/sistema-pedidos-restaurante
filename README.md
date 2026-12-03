# Sistema de Gerenciamento de Pedidos para Restaurante

DISCIPLINA - Engenharia de Software (UFERSA, Campus Pau dos Ferros), 2026.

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

Precisa só do **Docker**. Não precisa instalar Node nem MySQL.

    git clone https://github.com/Mateusvct1/sistema-pedidos-restaurante.git
    cd sistema-pedidos-restaurante
    docker compose up --build

Após subir os containers, a aplicação estará disponível nos seguintes endereços:
- **Front-end:** `http://localhost:5173`
- **API:** `http://localhost:3001`

*(Certifique-se de que as portas `3001` e `5173` estejam livres antes de executar.)*

**Comandos úteis:**
- **Parar a execução:** `Ctrl + C` ou `docker compose down`
- **Subir novamente (sem rebuild):** `docker compose up`
- **Resetar o banco de dados:** `docker compose down -v` (apaga os volumes e recria o banco do zero na próxima execução)

**Sobre o banco de dados:**
Na primeira execução, o MySQL é populado automaticamente com os scripts da pasta `docker/initdb` (criando o usuário gerente e alguns produtos de exemplo). Os dados ficam salvos entre as execuções. Caso queira subir com um banco próprio, basta colocar o seu arquivo `.sql` como `docker/initdb/99-banco_completo.sql` antes do primeiro `docker compose up` (mais detalhes em `docker/initdb/LEIA-ME.txt`).

> **Nota:** A senha do banco e o `JWT_SECRET` definidos no `docker-compose.yml` são configurações padrão apenas para ambiente de desenvolvimento e demonstração.

**Primeiro acesso**

- E-mail: `gerente@restaurante.com`
- Senha: `123456`

Recomenda-seque troque a senha em **Meu perfil** após entrar. Com o gerente, crie usuários atendente e cozinheiro na aba **Usuários**.

## 7. Link do protótipo

O protótipo navegável é o próprio sistema funcionando (MVP). Para navegar nele, siga as instruções de execução da seção 6: [https://github.com/Mateusvct1/sistema-pedidos-restaurante](https://github.com/Mateusvct1/sistema-pedidos-restaurante).

## 8. Integrantes da equipe

- Mateus Victor da Cunha Tomás: desenvolvimento, testes e documentação

## 9. Status atual do desenvolvimento

MVP funcional. Estão implementados: login por perfil, gestão de produtos e usuários, cardápio público, registro, edição e cancelamento de pedidos, fluxo de status entre salão e cozinha, comandas por mesa, finalizar dia e histórico para o gerente.

Fora do escopo desta versão (conforme o documento de requisitos): pagamento online, controle de estoque, emissão de nota fiscal e aplicativo móvel nativo. Os testes realizados até agora foram manuais (navegador, API e conferência no banco); não há suíte de testes automatizados.

---

## 10. Arquitetura Mínima

### Visão Geral e Fluxo Básico

Aplicação web em três camadas: **Front-end** (React na porta `5173`), **API** (Node.js com Express na porta `3001`) e **Banco de Dados** (MySQL 8).

    [Navegador / React (5173)] --(HTTP + Token JWT)--> [API Express (3001)] --(mysql2)--> [MySQL 8]

**Fluxo básico de funcionamento (ex: criação de pedido):**
1. O atendente informa a mesa e os itens na interface React.
2. O front-end envia uma requisição `POST /api/pedidos` com o token JWT no cabeçalho.
3. As rotas e middlewares validam o token e verificam se o perfil possui permissão (`ATENDENTE`). Caso contrário, a API retorna erro `403`.
4. O *controller* repassa os dados ao *service*, que executa a transação no MySQL (gera o número do dia, grava o pedido com status `RECEBIDO` e insere os itens).
5. A API devolve o pedido criado em JSON e a interface atualiza a lista do salão e da cozinha.

### Responsabilidades dos Principais Componentes

**Back-End**

| Componente | Responsabilidade |
|---|---|
| `server.js` | Inicia a aplicação, aplica segurança (*helmet*, *CORS*, limite de tentativas de login) e registra as rotas |
| `routes/` | Define cada *endpoint* e quais perfis podem acessá-lo |
| `middlewares/` | `autenticar` valida o token JWT e `autorizarPerfis` libera apenas os perfis permitidos |
| `controllers/` | Lê a requisição HTTP, chama o *service* correspondente e devolve a resposta com o código de status |
| `services/` | Regras de negócio e acesso ao banco (validações, transações, transições de status e arquivamento) |
| `config/db.js` | *Pool* de conexões com o MySQL |

**Front-End**

| Componente | Responsabilidade |
|---|---|
| `App.jsx` | Guarda a sessão do usuário e exibe as abas conforme o perfil logado |
| `models/` | Classes de domínio (`Usuario`, `Pedido`, `Produto`, `ItemPedido`) com cálculos e permissões |
| `services/api.js` | Monta as requisições HTTP, envia o token e trata os erros |
| `components/` | Uma tela por funcionalidade (cardápio, login, pedidos, comandas, cozinha, produtos, usuários, histórico) |

### Modelo de Dados

O banco relacional possui quatro tabelas principais: `Usuario`, `Pedido`, `ItemPedido` e `Produto`.
- Um `Usuario` registra vários `Pedido` (1:N).
- Um `Pedido` contém vários `ItemPedido` (1:N), e cada item está ligado a um `Produto`.
- A coluna `arquivado_em` na tabela `Pedido` marca os pedidos arquivados ao executar **Finalizar dia**.

---

## 11. Backlog Atualizado

**Prioridade:** Alta, Média ou Baixa.  
**Status:** Implementado, Parcialmente implementado ou Não implementado.

| ID | História de usuário | Prioridade | Status |
|---|---|---|---|
| US01 | Como atendente, quero registrar o pedido de uma mesa com seus itens, para que a cozinha saiba o que preparar. | Alta | Implementado |
| US02 | Como cozinheiro, quero ver os pedidos e marcá-los como "em preparo" e "pronto". | Alta | Implementado |
| US03 | Como atendente, quero marcar o pedido pronto como "entregue". | Alta | Implementado |
| US04 | Como funcionário, quero entrar com e-mail e senha, para acessar só o que o meu perfil permite. | Alta | Implementado |
| US05 | Como cliente, quero ver o cardápio sem fazer login. | Alta | Implementado |
| US06 | Como gerente, quero cadastrar, editar, excluir e ativar/desativar produtos. | Alta | Implementado |
| US07 | Como gerente, quero cadastrar, editar e desativar usuários. | Alta | Implementado |
| US08 | Como atendente, quero editar os itens e cancelar pedidos que ainda não foram entregues. | Média | Implementado |
| US09 | Como atendente, quero ver as comandas por mesa, com total, e fechar a comanda quando a mesa pagar. | Média | Implementado |
| US10 | Como equipe, queremos um número do dia (1, 2, 3...) em cada pedido. | Média | Implementado |
| US11 | Como gerente, quero finalizar o dia, arquivando os pedidos entregues. | Média | Implementado |
| US12 | Como gerente, quero consultar o histórico dos dias finalizados, com quantidade de pedidos e total vendido. | Média | Implementado |
| US13 | Como equipe, queremos que as telas se atualizem sozinhas a cada 5 segundos. | Média | Implementado |
| US14 | Como usuário, quero trocar a minha senha em "Meu perfil". | Média | Implementado |
| US15 | Como desenvolvedor, quero testes automatizados. | Baixa | Não implementado |
| US16 | Como usuário, quero uma revisão de acessibilidade (teclado, contraste, leitores de tela). | Baixa | Não implementado |
| US17 | Como cliente, quero pagar pelo sistema (Pix ou cartão). | Baixa | Não implementado (fora do escopo) |
| US18 | Como gerente, quero controlar o estoque. | Baixa | Não implementado (fora do escopo) |
| US19 | Como gerente, quero emitir nota fiscal pelo sistema. | Baixa | Não implementado (fora do escopo) |
| US20 | Como atendente, quero um aplicativo móvel nativo. | Baixa | Não implementado (fora do escopo) |
