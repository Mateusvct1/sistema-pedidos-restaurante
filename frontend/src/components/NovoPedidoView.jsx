import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api';
import { Produto } from '../models/Produto';
import { ItemPedido } from '../models/ItemPedido';
import { Pedido } from '../models/Pedido';
import { normalizarNomeMesa } from '../utils/mesaUtils';

export default function NovoPedidoView({ token, onPedidoCriado, onAbrirComandaMesa }) {
  const [produtos, setProdutos] = useState([]);
  const [pedidosExistentes, setPedidosExistentes] = useState([]);
  const [numeroMesa, setNumeroMesa] = useState('');
  const [cliente, setCliente] = useState('');
  const [produtoSelecionadoId, setProdutoSelecionadoId] = useState('');
  const [quantidade, setQuantidade] = useState(1);
  const [observacao, setObservacao] = useState('');
  const [itens, setItens] = useState([]);

  const [editandoIdx, setEditandoIdx] = useState(null);
  const [editQtd, setEditQtd] = useState(1);
  const [editObs, setEditObs] = useState('');

  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const carregarDados = useCallback(async () => {
    setErro('');
    try {
      const [dadosProd, dadosPed] = await Promise.all([
        apiRequest('/api/produtos', { token }),
        apiRequest('/api/pedidos', { token }).catch(() => [])
      ]);

      const listaProd = Array.isArray(dadosProd)
        ? dadosProd
        : Array.isArray(dadosProd?.produtos)
          ? dadosProd.produtos
          : [];
      const instanciasProd = listaProd.map((p) => new Produto(p)).filter((p) => p.disponivel);
      setProdutos(instanciasProd);
      if (instanciasProd.length > 0) {
        setProdutoSelecionadoId((prev) => prev || String(instanciasProd[0].id));
      }

      const listaPed = Array.isArray(dadosPed)
        ? dadosPed
        : Array.isArray(dadosPed?.pedidos)
          ? dadosPed.pedidos
          : [];
      setPedidosExistentes(listaPed.map((p) => new Pedido(p)));
    } catch (err) {
      setErro(err.message || 'Erro ao carregar cardápio.');
    }
  }, [token]);

  useEffect(() => {
    let ativo = true;

    async function buscarInicial() {
      setErro('');
      try {
        const [dadosProd, dadosPed] = await Promise.all([
          apiRequest('/api/produtos', { token }),
          apiRequest('/api/pedidos', { token }).catch(() => [])
        ]);

        if (!ativo) {
          return;
        }

        const listaProd = Array.isArray(dadosProd)
          ? dadosProd
          : Array.isArray(dadosProd?.produtos)
            ? dadosProd.produtos
            : [];
        const instanciasProd = listaProd.map((p) => new Produto(p)).filter((p) => p.disponivel);
        setProdutos(instanciasProd);
        if (instanciasProd.length > 0) {
          setProdutoSelecionadoId((prev) => prev || String(instanciasProd[0].id));
        }

        const listaPed = Array.isArray(dadosPed)
          ? dadosPed
          : Array.isArray(dadosPed?.pedidos)
            ? dadosPed.pedidos
            : [];
        setPedidosExistentes(listaPed.map((p) => new Pedido(p)));
      } catch (err) {
        if (ativo) {
          setErro(err.message || 'Erro ao carregar cardápio.');
        }
      }
    }

    buscarInicial();

    return () => {
      ativo = false;
    };
  }, [token]);

  const mesaFormatada = useMemo(() => {
    if (!numeroMesa.trim()) return '';
    return normalizarNomeMesa(numeroMesa);
  }, [numeroMesa]);

  const comandaAbertaExistente = useMemo(() => {
    if (!mesaFormatada) return null;
    const pedidosDaMesa = pedidosExistentes.filter(
      (p) => normalizarNomeMesa(p.mesa) === mesaFormatada && p.status !== 'ENTREGUE'
    );
    if (pedidosDaMesa.length === 0) return null;
    return {
      mesa: mesaFormatada,
      quantidadePedidos: pedidosDaMesa.length
    };
  }, [mesaFormatada, pedidosExistentes]);

  function handleAdicionarItem(e) {
    e.preventDefault();
    setErro('');

    const prod = produtos.find((p) => String(p.id) === String(produtoSelecionadoId));
    if (!prod) {
      setErro('Selecione um produto válido.');
      return;
    }

    const qtdNum = Math.max(1, Number(quantidade) || 1);
    const novoItem = new ItemPedido({
      produto_id: prod.id,
      produto_nome: prod.nome,
      quantidade: qtdNum,
      preco_unitario: prod.preco,
      observacao: observacao.trim()
    });

    setItens((prev) => [...prev, novoItem]);
    setQuantidade(1);
    setObservacao('');
  }

  function handleIniciarEdicao(idx, item) {
    setErro('');
    setEditandoIdx(idx);
    setEditQtd(Math.max(1, Number(item.quantidade) || 1));
    setEditObs(item.observacao || '');
  }

  function handleCancelarEdicao() {
    setEditandoIdx(null);
    setEditQtd(1);
    setEditObs('');
  }

  function handleSalvarEdicaoItem(idx) {
    const qtdLimpa = Math.max(1, Number(editQtd) || 1);
    setItens((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        return new ItemPedido({
          produto_id: item.produto_id,
          produto_nome: item.produto_nome,
          quantidade: qtdLimpa,
          preco_unitario: item.preco_unitario,
          observacao: editObs.trim()
        });
      })
    );
    handleCancelarEdicao();
  }

  function handleRemoverItem(index) {
    if (editandoIdx === index) {
      handleCancelarEdicao();
    } else if (editandoIdx !== null && index < editandoIdx) {
      setEditandoIdx((prev) => prev - 1);
    }
    setItens((prev) => prev.filter((_, idx) => idx !== index));
  }

  const pedidoRascunho = new Pedido({ mesa: mesaFormatada, itens });

  async function handleEnviarPedido(e) {
    e.preventDefault();
    setErro('');

    if (!mesaFormatada) {
      setErro('Informe o número da mesa.');
      return;
    }
    if (itens.length === 0) {
      setErro('Adicione pelo menos um item ao pedido.');
      return;
    }

    setEnviando(true);
    try {
      const payload = pedidoRascunho.toCreatePayload();
      payload.mesa = mesaFormatada;
      if (cliente.trim()) {
        payload.nome_cliente = cliente.trim();
      }
      await apiRequest('/api/pedidos', {
        method: 'POST',
        token,
        body: payload
      });
      setNumeroMesa('');
      setCliente('');
      setItens([]);
      handleCancelarEdicao();
      await carregarDados();
      if (onPedidoCriado) onPedidoCriado();
    } catch (err) {
      setErro(err.message || 'Erro ao enviar pedido.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Novo Pedido</h1>
          <p className="page-subtitle">
            Informe o número da mesa, monte os itens do cardápio e envie para a cozinha.
          </p>
        </div>

        <button
          type="button"
          onClick={handleEnviarPedido}
          disabled={enviando || itens.length === 0}
          className="btn-primary"
          style={{ padding: '11px 18px' }}
        >
          {enviando ? 'Enviando...' : `Enviar Pedido (${pedidoRascunho.getTotalFormatado()})`}
        </button>
      </div>

      {erro && (
        <p style={{ color: 'var(--danger-text)', fontSize: 14, marginBottom: 14 }}>
          {erro}
        </p>
      )}

      <div className="split-grid-360">
        <div style={{ display: 'grid', gap: 20 }}>
          <div className="card">
            <h2 style={{ margin: '0 0 14px', fontSize: 18 }}>Dados do atendimento</h2>
            <div className="form-2col">
              <label className="field-label">
                Número da Mesa *
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      padding: '9px 12px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-subtle)',
                      fontWeight: 600,
                      fontSize: 14,
                      color: 'var(--text-body)',
                      userSelect: 'none'
                    }}
                  >
                    Mesa
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Ex: 02"
                    value={numeroMesa}
                    onChange={(e) => setNumeroMesa(e.target.value.replace(/[^\d]/g, ''))}
                    required
                    className="field-input"
                    style={{ flex: 1 }}
                  />
                </div>
              </label>

              <label className="field-label">
                Cliente
                <input
                  type="text"
                  placeholder="Opcional"
                  value={cliente}
                  onChange={(e) => setCliente(e.target.value)}
                  className="field-input"
                />
              </label>
            </div>

            {comandaAbertaExistente && (
              <div
                style={{
                  marginTop: 12,
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--status-preparo-fg)',
                  backgroundColor: 'var(--status-preparo-bg)',
                  color: 'var(--status-preparo-fg)',
                  fontSize: 13,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap'
                }}
              >
                <span>
                  A <strong>{comandaAbertaExistente.mesa}</strong> já possui comanda aberta ({comandaAbertaExistente.quantidadePedidos}{' '}
                  {comandaAbertaExistente.quantidadePedidos === 1 ? 'pedido' : 'pedidos'}).
                </span>
                {onAbrirComandaMesa && (
                  <button
                    type="button"
                    onClick={() => onAbrirComandaMesa(comandaAbertaExistente.mesa)}
                    className="btn-outline"
                    style={{ padding: '4px 10px', fontSize: 12 }}
                  >
                    Abrir comanda
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="card">
            <h2 style={{ margin: '0 0 14px', fontSize: 18 }}>Adicionar Item do Cardápio</h2>

            <form onSubmit={handleAdicionarItem} className="add-item-grid">
              <label className="field-label">
                Produto
                <select
                  value={produtoSelecionadoId}
                  onChange={(e) => setProdutoSelecionadoId(e.target.value)}
                  className="field-input"
                >
                  {produtos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome} — {p.getPrecoFormatado()}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-label">
                Qtd
                <input
                  type="number"
                  min="1"
                  value={quantidade}
                  onChange={(e) => setQuantidade(e.target.value)}
                  className="field-input"
                />
              </label>

              <label className="field-label">
                Observação
                <input
                  type="text"
                  placeholder="Ex: Sem picles"
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  className="field-input"
                />
              </label>

              <button type="submit" className="btn-secondary-soft">
                + Adicionar
              </button>
            </form>
          </div>
        </div>

        <aside className="card">
          <h2 style={{ margin: '0 0 14px', fontSize: 18 }}>
            Itens do Pedido ({itens.length})
          </h2>

          {itens.length === 0 ? (
            <p style={{ margin: '0 0 18px', color: 'var(--text-muted)', fontSize: 14 }}>
              Nenhum item adicionado ainda.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: 10, marginBottom: 18 }}>
              {itens.map((item, idx) => {
                const emEdicao = editandoIdx === idx;
                return (
                  <div
                    key={`${item.produto_id}-${idx}`}
                    style={{
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-subtle)',
                      borderRadius: 'var(--radius-md)',
                      padding: '10px 12px',
                      display: 'grid',
                      gap: 8
                    }}
                  >
                    {emEdicao ? (
                      <div style={{ display: 'grid', gap: 8 }}>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>
                          Editando: {item.produto_nome}
                        </div>

                        <div className="form-2col" style={{ gap: 8 }}>
                          <label className="field-label" style={{ fontSize: 12 }}>
                            Qtd
                            <input
                              type="number"
                              min="1"
                              value={editQtd}
                              onChange={(e) => setEditQtd(e.target.value)}
                              className="field-input"
                              style={{ padding: '6px 10px', fontSize: 13 }}
                            />
                          </label>

                          <label className="field-label" style={{ fontSize: 12 }}>
                            Observação
                            <input
                              type="text"
                              placeholder="Ex: Sem picles"
                              value={editObs}
                              onChange={(e) => setEditObs(e.target.value)}
                              className="field-input"
                              style={{ padding: '6px 10px', fontSize: 13 }}
                            />
                          </label>
                        </div>

                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            onClick={handleCancelarEdicao}
                            className="btn-outline"
                            style={{ padding: '5px 10px', fontSize: 12 }}
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSalvarEdicaoItem(idx)}
                            className="btn-primary"
                            style={{ padding: '5px 12px', fontSize: 12 }}
                          >
                            Salvar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: 10
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>
                            {item.quantidade}x {item.produto_nome}
                          </div>
                          {item.observacao && (
                            <div
                              style={{
                                fontSize: 12,
                                color: 'var(--text-muted)',
                                marginTop: 2
                              }}
                            >
                              Obs.: {item.observacao}
                            </div>
                          )}
                          <div
                            style={{
                              fontSize: 12,
                              color: 'var(--primary)',
                              fontWeight: 600,
                              marginTop: 4
                            }}
                          >
                            R$ {item.calcularSubtotal().toFixed(2).replace('.', ',')}
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => handleIniciarEdicao(idx, item)}
                            className="btn-outline"
                            style={{ padding: '4px 8px', fontSize: 12 }}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoverItem(idx)}
                            className="btn-danger-outline"
                            style={{ padding: '4px 8px', fontSize: 12 }}
                          >
                            Remover
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div
            style={{
              borderTop: '1px solid var(--border-color)',
              paddingTop: 14,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 16,
              fontWeight: 700
            }}
          >
            <span>Total</span>
            <span style={{ color: 'var(--primary)' }}>
              {pedidoRascunho.getTotalFormatado()}
            </span>
          </div>
        </aside>
      </div>
    </section>
  );
}
