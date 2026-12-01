export class ItemPedido {
  constructor({
    id = null,
    pedido_id = null,
    produto_id = null,
    produto_nome = '',
    quantidade = 1,
    preco_unitario = 0,
    observacao = ''
  } = {}) {
    this.id = id;
    this.pedido_id = pedido_id;
    this.produto_id = Number(produto_id);
    this.produto_nome = produto_nome;
    this.quantidade = Number(quantidade);
    this.preco_unitario = Number(preco_unitario);
    this.observacao = observacao || '';
  }

  calcularSubtotal() {
    return Number((this.quantidade * this.preco_unitario).toFixed(2));
  }

  getSubtotalFormatado() {
    return this.calcularSubtotal().toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  }

  toPayload() {
    const payload = {
      produto_id: this.produto_id,
      quantidade: this.quantidade
    };
    if (this.observacao && this.observacao.trim()) {
      payload.observacao = this.observacao.trim();
    }
    return payload;
  }
}
