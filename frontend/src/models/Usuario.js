export class Usuario {
  constructor({ id = null, nome = '', email = '', perfil = '', ativo = true } = {}) {
    this.id = id;
    this.nome = nome;
    this.email = email;
    this.perfil = perfil;
    this.ativo = Boolean(ativo);
  }

  getDescricaoPerfil() {
    const mapa = {
      GERENTE: 'Gerente',
      ATENDENTE: 'Atendente',
      COZINHEIRO: 'Cozinheiro',
      CLIENTE: 'Cliente'
    };
    return mapa[this.perfil] || this.perfil;
  }

  login() {
    return this.perfil === 'GERENTE' || this.perfil === 'ATENDENTE' || this.perfil === 'COZINHEIRO';
  }

  consultarCardapio() {
    return this.perfil === 'ATENDENTE' || this.perfil === 'CLIENTE';
  }

  gerenciarProdutos() {
    return this.perfil === 'GERENTE';
  }

  gerenciarUsuarios() {
    return this.perfil === 'GERENTE';
  }

  finalizarDia() {
    return this.perfil === 'GERENTE';
  }

  registrarPedido() {
    return this.perfil === 'ATENDENTE';
  }

  visualizarPedidos() {
    return this.perfil === 'GERENTE' || this.perfil === 'ATENDENTE' || this.perfil === 'COZINHEIRO';
  }

  atualizarPreparoCozinha(pedido) {
    if (this.perfil !== 'COZINHEIRO') return false;
    if (!pedido) return false;
    return pedido.status === 'RECEBIDO' || pedido.status === 'EM_PREPARO';
  }

  marcarEntregue(pedido) {
    if (this.perfil !== 'ATENDENTE') return false;
    if (!pedido) return false;
    return pedido.status === 'PRONTO';
  }
}
