-- Dados iniciais para desenvolvimento.
-- Login do gerente: gerente@restaurante.com / 123456 (troque a senha após o primeiro acesso)
INSERT INTO Usuario (nome, email, senha, perfil, ativo)
VALUES ('Gerente', 'gerente@restaurante.com', '$2b$10$hOHM59OWilMj8T2HlxrAue7FDoTB.DBidrmlXkRzcKih5zSCLjBC.', 'GERENTE', TRUE);

INSERT INTO Produto (nome, preco, descricao, categoria, disponivel) VALUES
  ('Caldinho de feijão', 14.90, 'Acompanha torresmo e cheiro-verde', 'Entrada', TRUE),
  ('Baião de Dois', 32.00, 'Arroz, feijão de corda, queijo coalho, nata e carne de sol desfiada', 'Prato', TRUE),
  ('Caldo de Cana', 8.00, 'Copo 400 ml com limão', 'Bebida', TRUE),
  ('Doce de Leite', 13.50, 'Doce caseiro', 'Sobremesa', TRUE);
