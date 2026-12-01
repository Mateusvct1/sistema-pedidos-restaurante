export class Produto {
  constructor({
    id = null,
    nome = '',
    categoria = 'Entrada',
    preco = 0,
    descricao = '',
    disponivel = true
  } = {}) {
    this.id = id;
    this.nome = nome;
    this.categoria = categoria;
    this.preco = Number(preco) || 0;
    this.descricao = descricao;
    this.disponivel = Boolean(disponivel);
  }

  getPrecoFormatado() {
    return `R$ ${this.preco.toFixed(2).replace('.', ',')}`;
  }

  toPayload() {
    return {
      nome: String(this.nome || '').trim(),
      categoria: String(this.categoria || '').trim(),
      preco: Number(this.preco) || 0,
      descricao: String(this.descricao || '').trim(),
      disponivel: this.disponivel
    };
  }
}
