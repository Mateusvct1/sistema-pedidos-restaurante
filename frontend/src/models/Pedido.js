import { ItemPedido } from './ItemPedido';

const ORDEM_STATUS = ['RECEBIDO', 'EM_PREPARO', 'PRONTO', 'ENTREGUE'];

const ROTULO_STATUS = {
  RECEBIDO: 'Recebido',
  EM_PREPARO: 'Em preparo',
  PRONTO: 'Pronto',
  ENTREGUE: 'Entregue'
};

export class Pedido {
  constructor({
    id = null,
    numero_dia = null,
    mesa = '',
    nome_cliente = '',
    status = 'RECEBIDO',
    data_hora = null,
    criado_em = null,
    usuario_id = null,
    fechado_em = null,
    itens = []
  } = {}) {
    this.id = id;
    this.numero_dia = numero_dia;
    this.mesa = mesa;
    this.cliente = nome_cliente || '';
    this.status = status;
    this.data_hora = data_hora || criado_em;
    this.usuario_id = usuario_id;
    this.fechado_em = fechado_em;
    this.itens = Array.isArray(itens)
      ? itens.map((item) => (item instanceof ItemPedido ? item : new ItemPedido(item)))
      : [];
  }

  getDescricaoStatus() {
    return ROTULO_STATUS[this.status] || this.status || 'Recebido';
  }

  getHorarioFormatado() {
    if (!this.data_hora) return '--:--';
    const data = new Date(this.data_hora);
    if (Number.isNaN(data.getTime())) return String(this.data_hora).slice(0, 5);
    return data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  getProximoStatus() {
    const idx = ORDEM_STATUS.indexOf(this.status);
    if (idx === -1 || idx >= ORDEM_STATUS.length - 1) return null;
    return ORDEM_STATUS[idx + 1];
  }

  calcularTotal() {
    const soma = this.itens.reduce((acc, item) => acc + item.calcularSubtotal(), 0);
    return Number(soma.toFixed(2));
  }

  getTotalFormatado() {
    return `R$ ${this.calcularTotal().toFixed(2).replace('.', ',')}`;
  }

  getResumoItensTexto() {
    if (!Array.isArray(this.itens) || !this.itens.length) return 'Sem itens';
    return this.itens
      .map((i) => {
        const nome = i.produto_nome || `Produto #${i.produto_id}`;
        const qtd = Number(i.quantidade) || 1;
        return qtd > 1 ? `${qtd} ${nome.toLowerCase()}` : nome;
      })
      .join(', ');
  }

  toCreatePayload() {
    return {
      mesa: this.mesa.trim(),
      itens: this.itens.filter((i) => i.quantidade > 0).map((item) => item.toPayload())
    };
  }
}
