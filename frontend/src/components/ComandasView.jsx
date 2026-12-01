import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api';
import { Pedido } from '../models/Pedido';
import { Produto } from '../models/Produto';
import { ItemPedido } from '../models/ItemPedido';
import { normalizarNomeMesa } from '../utils/mesaUtils';

function obterBadgeStatus(status) {
  switch (status) {
    case 'RECEBIDO':
      return {
        label: 'Recebido',
        bg: 'var(--status-recebido-bg)',
        fg: 'var(--status-recebido-fg)'
      };
    case 'EM_PREPARO':
      return {
        label: 'Em preparo',
        bg: 'var(--status-preparo-bg)',
        fg: 'var(--status-preparo-fg)'
      };
    case 'PRONTO':
      return {
        label: 'Pronto',
        bg: 'var(--status-pronto-bg)',
        fg: 'var(--status-pronto-fg)'
      };
    case 'ENTREGUE':
      return {
        label: 'Entregue',
        bg: 'var(--status-entregue-bg)',
        fg: 'var(--status-entregue-fg)'
      };
    default:
      return {
        label: status || 'Recebido',
        bg: 'var(--status-entregue-bg)',
        fg: 'var(--status-entregue-fg)'
      };
  }
}

function extrairHoraAtendimento(pedido) {
  const bruto =
    pedido?.criado_em ||
    pedido?.created_at ||
    pedido?.data_criacao ||
    pedido?.dataHora ||
    pedido?.data_hora ||
    pedido?.hora ||
    pedido?.atualizado_em ||
    pedido?.updated_at;

  if (!bruto) return '';

  if (typeof bruto === 'string' && /^\d{2}:\d{2}(:\d{2})?$/.test(bruto.trim())) {
    return bruto.trim().slice(0, 5);
  }

  const data = new Date(bruto);
  if (Number.isNaN(data.getTime())) {
    return String(bruto);
  }

  return data.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

function normalizarItensPedido(pedido) {
  const rawItens = Array.isArray(pedido?.itens) ? pedido.itens : [];
  return rawItens.map(
    (item) =>
      new ItemPedido({
        id: item.id,
        produto_id: item.produto_id ?? item.produtoId ?? item.id,
        produto_nome: item.produto_nome || item.nome || `Produto #${item.produto_id || ''}`,
        quantidade: Math.max(1, Number(item.quantidade) || 1),
        preco_unitario: Number(item.preco_unitario ?? item.preco ?? 0) || 0,
        observacao: item.observacao || ''
      })
  );
}

export default function ComandasView({ token, mesaInicial = '', onIrNovoPedido }) {
  const [pedidos, setPedidos] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [mesaSelecionada, setMesaSelecionada] = useState(() =>
    mesaInicial ? normalizarNomeMesa(mesaInicial) : ''
  );
  const [apenasAtivas, setApenasAtivas] = useState(true);
  const [carregando, setCarregando] = useState(true);
  const [salvandoPedidoId, setSalvandoPedidoId] = useState(null);
  const [limpandoMesa, setLimpandoMesa] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  const [novoProdutoId, setNovoProdutoId] = useState('');
  const [novaQtd, setNovaQtd] = useState(1);
  const [novaObs, setNovaObs] = useState('');
  const [pedidoAlvoAdicao, setPedidoAlvoAdicao] = useState('');

  const [itemEmEdicao, setItemEmEdicao] = useState(null);
  const [editQtd, setEditQtd] = useState(1);
  const [editObs, setEditObs] = useState('');

  const carregarDados = useCallback(async () => {
    setErro('');
    setCarregando(true);
    try {
      const [dadosPed, dadosProd] = await Promise.all([
        apiRequest('/api/pedidos', { token }),
        apiRequest('/api/produtos', { token }).catch(() => [])
      ]);

      const listaPed = Array.isArray(dadosPed)
        ? dadosPed
        : Array.isArray(dadosPed?.pedidos)
          ? dadosPed.pedidos
          : [];
      setPedidos(listaPed.map((p) => new Pedido(p)));

      const listaProd = Array.isArray(dadosProd)
        ? dadosProd
        : Array.isArray(dadosProd?.produtos)
          ? dadosProd.produtos
          : [];
      const instanciasProd = listaProd.map((p) => new Produto(p)).filter((p) => p.disponivel);
      setProdutos(instanciasProd);
      if (instanciasProd.length > 0) {
        setNovoProdutoId((prev) => prev || String(instanciasProd[0].id));
      }
    } catch (err) {
      setErro(err.message || 'Erro ao carregar comandas.');
    } finally {
      setCarregando(false);
    }
  }, [token]);

  useEffect(() => {
    let ativo = true;

    async function buscarInicial() {
      setErro('');
      setCarregando(true);
      try {
        const [dadosPed, dadosProd] = await Promise.all([
          apiRequest('/api/pedidos', { token }),
          apiRequest('/api/produtos', { token }).catch(() => [])
        ]);

        if (!ativo) {
          return;
        }

        const listaPed = Array.isArray(dadosPed)
          ? dadosPed
          : Array.isArray(dadosPed?.pedidos)
            ? dadosPed.pedidos
            : [];
        setPedidos(listaPed.map((p) => new Pedido(p)));

        const listaProd = Array.isArray(dadosProd)
          ? dadosProd
          : Array.isArray(dadosProd?.produtos)
            ? dadosProd.produtos
            : [];
        const instanciasProd = listaProd.map((p) => new Produto(p)).filter((p) => p.disponivel);
        setProdutos(instanciasProd);
        if (instanciasProd.length > 0) {
          setNovoProdutoId((prev) => prev || String(instanciasProd[0].id));
        }
      } catch (err) {
        if (ativo) {
          setErro(err.message || 'Erro ao carregar comandas.');
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    buscarInicial();

    return () => {
      ativo = false;
    };
  }, [token]);

  const comandas = useMemo(() => {
    const mapa = new Map();

    for (const pedido of pedidos) {
      if (pedido.fechado_em) continue;
      const chaveMesa = normalizarNomeMesa(pedido.mesa) || 'Sem mesa';
      const hora = extrairHoraAtendimento(pedido);

      if (!mapa.has(chaveMesa)) {
        mapa.set(chaveMesa, {
          mesa: chaveMesa,
          pedidos: [],
          total: 0,
          totalItens: 0,
          clientes: new Set(),
          horarios: []
        });
      }

      const grupo = mapa.get(chaveMesa);
      grupo.pedidos.push({ pedido, hora });
      grupo.total += Number(pedido.calcularTotal()) || 0;
      const qtdItensPedido = normalizarItensPedido(pedido).reduce(
        (acc, item) => acc + (Number(item.quantidade) || 1),
        0
      );
      grupo.totalItens += qtdItensPedido;

      if (pedido.cliente) {
        grupo.clientes.add(String(pedido.cliente).trim());
      }
      if (hora) {
        grupo.horarios.push(hora);
      }
    }

    const listaComandas = Array.from(mapa.values()).map((c) => {
      const temAberto = c.pedidos.some(({ pedido }) => pedido.status !== 'ENTREGUE');
      return {
        mesa: c.mesa,
        pedidos: c.pedidos,
        total: c.total,
        totalItens: c.totalItens,
        clientes: Array.from(c.clientes),
        ultimaHora: c.horarios.length > 0 ? c.horarios[c.horarios.length - 1] : '',
        aberta: temAberto
      };
    });

    if (!apenasAtivas) return listaComandas;
    return listaComandas.filter((c) => c.aberta);
  }, [pedidos, apenasAtivas]);

  const comandaDetalhada = useMemo(() => {
    if (!comandas.length) return null;
    return comandas.find((c) => c.mesa === mesaSelecionada) || comandas[0];
  }, [comandas, mesaSelecionada]);

  const pedidosEditaveis = useMemo(() => {
    if (!comandaDetalhada) return [];
    return comandaDetalhada.pedidos.filter(({ pedido }) => pedido.status !== 'ENTREGUE');
  }, [comandaDetalhada]);

  const pedidoAlvoEfetivo = useMemo(() => {
    if (pedidosEditaveis.length === 0) return '';
    const ids = pedidosEditaveis.map(({ pedido }) => String(pedido.id));
    if (ids.includes(String(pedidoAlvoAdicao))) {
      return String(pedidoAlvoAdicao);
    }
    return ids[0];
  }, [pedidosEditaveis, pedidoAlvoAdicao]);

  async function persistirItensPedido(pedido, novosItens) {
    setErro('');
    setAviso('');

    if (pedido.status === 'ENTREGUE') {
      setErro('Não é possível alterar itens de um pedido já entregue.');
      return;
    }

    if (!Array.isArray(novosItens) || novosItens.length === 0) {
      setErro('O pedido precisa manter pelo menos 1 item.');
      return;
    }

    setSalvandoPedidoId(pedido.id);

    const itensPayload = novosItens.map((it) => ({
      produto_id: it.produto_id,
      produto_nome: it.produto_nome,
      quantidade: Math.max(1, Number(it.quantidade) || 1),
      preco_unitario: Number(it.preco_unitario) || 0,
      observacao: String(it.observacao || '').trim()
    }));

    try {
      await apiRequest(`/api/pedidos/${pedido.id}/itens`, {
        method: 'PUT',
        token,
        body: { itens: itensPayload }
      });

      setItemEmEdicao(null);
      setAviso('Comanda atualizada com sucesso.');
      await carregarDados();
    } catch (err) {
      setErro(err.message || 'Não foi possível atualizar os itens da comanda.');
    } finally {
      setSalvandoPedidoId(null);
    }
  }

  async function handleCancelarPedido(pedido) {
    if (!window.confirm(`Cancelar o pedido #${pedido.numero_dia ?? pedido.id}? Esta ação não pode ser desfeita.`)) return;
    setErro('');
    setAviso('');
    setSalvandoPedidoId(pedido.id);

    try {
      await apiRequest(`/api/pedidos/${pedido.id}`, {
        method: 'DELETE',
        token
      });

      setPedidos((prev) => prev.filter((p) => String(p.id) !== String(pedido.id)));
      setItemEmEdicao(null);
      setAviso(`Pedido #${pedido.numero_dia ?? pedido.id} cancelado e removido da comanda.`);
      await carregarDados();
    } catch (err) {
      setErro(err.message || 'Não foi possível cancelar o pedido.');
    } finally {
      setSalvandoPedidoId(null);
    }
  }

  async function handleFecharComanda(mesa) {
    if (!window.confirm(`Fechar a comanda da ${normalizarNomeMesa(mesa)}? Os pedidos continuam guardados no histórico, mas a comanda sai desta tela.`)) return;
    setErro('');
    setAviso('');
    setLimpandoMesa(true);

    const mesaNorm = normalizarNomeMesa(mesa);

    try {
      await apiRequest(`/api/pedidos/mesa/${encodeURIComponent(mesaNorm)}/fechar`, {
        method: 'POST',
        token
      });

      setPedidos((prev) => prev.filter((p) => normalizarNomeMesa(p.mesa) !== mesaNorm));
      setItemEmEdicao(null);
      if (mesaSelecionada === mesaNorm) {
        setMesaSelecionada('');
      }
      setAviso(`Comanda da ${mesaNorm} fechada. Os pedidos continuam guardados no histórico.`);
      await carregarDados();
    } catch (err) {
      setErro(err.message || 'Não foi possível fechar a comanda.');
    } finally {
      setLimpandoMesa(false);
    }
  }

  async function handleAdicionarItemComanda(e) {
    e.preventDefault();
    if (!comandaDetalhada) return;

    setErro('');
    setAviso('');

    const prod = produtos.find((p) => String(p.id) === String(novoProdutoId));
    if (!prod) {
      setErro('Selecione um produto válido.');
      return;
    }

    const quantidade = Math.max(1, Number(novaQtd) || 1);
    const observacao = novaObs.trim();
    const mesaAlvo = normalizarNomeMesa(comandaDetalhada.mesa);

    setLimpandoMesa(true);
    try {
      const novoPedido = await apiRequest('/api/pedidos', {
        method: 'POST',
        token,
        body: {
          mesa: mesaAlvo,
          itens: [
            {
              produto_id: prod.id,
              produto_nome: prod.nome,
              quantidade,
              preco_unitario: Number(prod.preco) || 0,
              observacao
            }
          ]
        }
      });

      setNovaQtd(1);
      setNovaObs('');
      setAviso(
        novoPedido?.id
          ? `Novo pedido #${novoPedido.numero_dia ?? novoPedido.id} criado para ${mesaAlvo} e adicionado à lista de pedidos.`
          : `Novo pedido criado para ${mesaAlvo} e adicionado à lista de pedidos.`
      );
      await carregarDados();
    } catch (err) {
      setErro(err.message || 'Não foi possível criar o novo pedido para a mesa.');
    } finally {
      setLimpandoMesa(false);
    }
  }

  function iniciarEdicaoItem(pedidoId, idx, item) {
    setErro('');
    setAviso('');
    setItemEmEdicao({ pedidoId, idx });
    setEditQtd(Math.max(1, Number(item.quantidade) || 1));
    setEditObs(item.observacao || '');
  }

  async function salvarEdicaoItem(pedido, idx) {
    const itensAtuais = normalizarItensPedido(pedido);
    const atualizados = itensAtuais.map((it, i) => {
      if (i !== idx) return it;
      return new ItemPedido({
        produto_id: it.produto_id,
        produto_nome: it.produto_nome,
        quantidade: Math.max(1, Number(editQtd) || 1),
        preco_unitario: it.preco_unitario,
        observacao: editObs.trim()
      });
    });
    await persistirItensPedido(pedido, atualizados);
  }

  async function removerItem(pedido, idx) {
    const itensAtuais = normalizarItensPedido(pedido);
    if (itensAtuais.length <= 1) {
      setErro('O pedido precisa ter pelo menos 1 item. Use "Cancelar pedido" se quiser removê-lo.');
      return;
    }
    const restantes = itensAtuais.filter((_, i) => i !== idx);
    await persistirItensPedido(pedido, restantes);
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Comandas</h1>
          <p className="page-subtitle">
            Acompanhe, adicione, edite ou remova itens, cancele pedidos ou feche a comanda.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={carregarDados}
            className="btn-outline"
            style={{ padding: '10px 14px' }}
          >
            Atualizar
          </button>
          {onIrNovoPedido && (
            <button type="button" onClick={onIrNovoPedido} className="btn-primary">
              + Novo pedido
            </button>
          )}
        </div>
      </div>

      <div
        className="card"
        style={{
          marginBottom: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap'
        }}
      >
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 14,
            fontWeight: 500,
            cursor: 'pointer'
          }}
        >
          <input
            type="checkbox"
            checked={apenasAtivas}
            onChange={(e) => setApenasAtivas(e.target.checked)}
          />
          Mostrar apenas comandas abertas (com pedidos não entregues)
        </label>

        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          {comandas.length} {comandas.length === 1 ? 'comanda' : 'comandas'} exibidas
        </span>
      </div>

      {erro && (
        <p style={{ color: 'var(--danger-text)', fontSize: 14, marginBottom: 14 }}>
          {erro}
        </p>
      )}
      {aviso && (
        <p style={{ color: 'var(--primary)', fontSize: 14, fontWeight: 600, marginBottom: 14 }}>
          {aviso}
        </p>
      )}

      {carregando ? (
        <div className="card" style={{ color: 'var(--text-muted)', fontSize: 14 }}>
          Carregando comandas...
        </div>
      ) : comandas.length === 0 ? (
        <div className="card" style={{ color: 'var(--text-muted)', fontSize: 14 }}>
          Nenhuma comanda encontrada no momento.
        </div>
      ) : (
        <div className="split-grid-360">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
              gap: 14,
              alignContent: 'start'
            }}
          >
            {comandas.map((comanda) => {
              const selecionada = comandaDetalhada?.mesa === comanda.mesa;
              return (
                <article
                  key={comanda.mesa}
                  onClick={() => {
                    setMesaSelecionada(comanda.mesa);
                    setItemEmEdicao(null);
                    setAviso('');
                    setErro('');
                  }}
                  className="card"
                  style={{
                    cursor: 'pointer',
                    borderColor: selecionada ? 'var(--primary)' : 'var(--border-color)',
                    backgroundColor: selecionada ? 'var(--primary-soft)' : 'var(--bg-surface)',
                    display: 'grid',
                    gap: 10
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8
                    }}
                  >
                    <strong style={{ fontSize: 17, color: 'var(--text-body)' }}>
                      {comanda.mesa}
                    </strong>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: comanda.aberta
                          ? 'var(--status-preparo-bg)'
                          : 'var(--status-entregue-bg)',
                        color: comanda.aberta
                          ? 'var(--status-preparo-fg)'
                          : 'var(--status-entregue-fg)'
                      }}
                    >
                      {comanda.aberta ? 'Aberta' : 'Finalizada'}
                    </span>
                  </div>

                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    {comanda.pedidos.length}{' '}
                    {comanda.pedidos.length === 1 ? 'pedido' : 'pedidos'}
                    {' · '}
                    {comanda.totalItens}{' '}
                    {comanda.totalItens === 1 ? 'item' : 'itens'}
                    {comanda.ultimaHora && ` · Atendido às ${comanda.ultimaHora}`}
                    {comanda.clientes.length > 0 && ` · ${comanda.clientes.join(', ')}`}
                  </div>

                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--primary)' }}>
                    R$ {comanda.total.toFixed(2).replace('.', ',')}
                  </div>
                </article>
              );
            })}
          </div>

          {comandaDetalhada && (
            <aside className="card" style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap'
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: 18 }}>
                    Detalhes · {comandaDetalhada.mesa}
                  </h2>
                  <strong style={{ color: 'var(--primary)', fontSize: 16 }}>
                    R$ {comandaDetalhada.total.toFixed(2).replace('.', ',')}
                  </strong>
                </div>

                <button
                  type="button"
                  disabled={limpandoMesa || salvandoPedidoId !== null}
                  onClick={() => handleFecharComanda(comandaDetalhada.mesa)}
                  className="btn-danger-outline"
                  style={{ padding: '6px 10px', fontSize: 12 }}
                >
                  {limpandoMesa ? 'Fechando...' : 'Fechar comanda'}
                </button>
              </div>

              {comandaDetalhada.clientes.length > 0 && (
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  Cliente(s):{' '}
                  <strong style={{ color: 'var(--text-body)' }}>
                    {comandaDetalhada.clientes.join(', ')}
                  </strong>
                </div>
              )}

              {produtos.length > 0 && pedidosEditaveis.length > 0 && (
                <form
                  onSubmit={handleAdicionarItemComanda}
                  style={{
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-subtle)',
                    borderRadius: 'var(--radius-md)',
                    padding: 12,
                    display: 'grid',
                    gap: 10
                  }}
                >
                  <strong style={{ fontSize: 13 }}>Adicionar item à comanda</strong>

                  {pedidosEditaveis.length > 1 && (
                    <label className="field-label" style={{ fontSize: 12 }}>
                      Pedido da mesa
                      <select
                        value={pedidoAlvoEfetivo}
                        onChange={(e) => setPedidoAlvoAdicao(e.target.value)}
                        className="field-input"
                        style={{ padding: '6px 10px', fontSize: 13 }}
                      >
                        {pedidosEditaveis.map(({ pedido: p }) => (
                          <option key={p.id} value={p.id}>
                            Pedido #{p.numero_dia ?? p.id} ({obterBadgeStatus(p.status).label})
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label className="field-label" style={{ fontSize: 12 }}>
                    Produto
                    <select
                      value={novoProdutoId}
                      onChange={(e) => setNovoProdutoId(e.target.value)}
                      className="field-input"
                      style={{ padding: '6px 10px', fontSize: 13 }}
                    >
                      {produtos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nome} — {p.getPrecoFormatado()}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="form-2col" style={{ gap: 8 }}>
                    <label className="field-label" style={{ fontSize: 12 }}>
                      Qtd
                      <input
                        type="number"
                        min="1"
                        value={novaQtd}
                        onChange={(e) => setNovaQtd(e.target.value)}
                        className="field-input"
                        style={{ padding: '6px 10px', fontSize: 13 }}
                      />
                    </label>

                    <label className="field-label" style={{ fontSize: 12 }}>
                      Observação
                      <input
                        type="text"
                        placeholder="Ex: Sem gelo"
                        value={novaObs}
                        onChange={(e) => setNovaObs(e.target.value)}
                        className="field-input"
                        style={{ padding: '6px 10px', fontSize: 13 }}
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={salvandoPedidoId !== null || limpandoMesa}
                    className="btn-secondary-soft"
                    style={{ padding: '7px 12px', fontSize: 13 }}
                  >
                    {salvandoPedidoId !== null ? 'Salvando...' : '+ Adicionar item'}
                  </button>
                </form>
              )}

              <div style={{ display: 'grid', gap: 10 }}>
                {comandaDetalhada.pedidos.map(({ pedido: ped, hora }) => {
                  const badge = obterBadgeStatus(ped.status);
                  const itensPedido = normalizarItensPedido(ped);
                  const salvandoEste = salvandoPedidoId === ped.id;
                  const bloqueado = ped.status === 'ENTREGUE';

                  return (
                    <div
                      key={ped.id}
                      style={{
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-subtle)',
                        borderRadius: 'var(--radius-md)',
                        padding: '10px 12px',
                        display: 'grid',
                        gap: 8
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap'
                        }}
                      >
                        <strong style={{ fontSize: 13 }}>
                          Pedido #{ped.numero_dia ?? ped.id}
                          {hora ? ` · ${hora}` : ''}
                        </strong>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: 'var(--radius-pill)',
                              backgroundColor: badge.bg,
                              color: badge.fg
                            }}
                          >
                            {badge.label}
                          </span>
                          <button
                            type="button"
                            disabled={salvandoEste || limpandoMesa || ped.status === 'ENTREGUE'}
                            title={ped.status === 'ENTREGUE' ? 'Pedidos entregues não podem ser cancelados' : undefined}
                            onClick={() => handleCancelarPedido(ped)}
                            className="btn-danger-outline"
                            style={{ padding: '2px 8px', fontSize: 11 }}
                          >
                            Cancelar pedido
                          </button>
                        </div>
                      </div>

                      {itensPedido.length === 0 ? (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          Sem itens neste pedido.
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gap: 6 }}>
                          {itensPedido.map((item, idx) => {
                            const editando =
                              !bloqueado &&
                              itemEmEdicao &&
                              String(itemEmEdicao.pedidoId) === String(ped.id) &&
                              itemEmEdicao.idx === idx;

                            return (
                              <div
                                key={`${item.produto_id || idx}-${idx}`}
                                style={{
                                  border: '1px solid var(--border-color)',
                                  backgroundColor: 'var(--bg-surface)',
                                  borderRadius: 'var(--radius-sm)',
                                  padding: '8px 10px'
                                }}
                              >
                                {editando ? (
                                  <div style={{ display: 'grid', gap: 8 }}>
                                    <div className="form-2col" style={{ gap: 8 }}>
                                      <label className="field-label" style={{ fontSize: 12 }}>
                                        Qtd
                                        <input
                                          type="number"
                                          min="1"
                                          value={editQtd}
                                          onChange={(e) => setEditQtd(e.target.value)}
                                          className="field-input"
                                          style={{ padding: '5px 8px', fontSize: 12 }}
                                        />
                                      </label>
                                      <label className="field-label" style={{ fontSize: 12 }}>
                                        Observação
                                        <input
                                          type="text"
                                          value={editObs}
                                          onChange={(e) => setEditObs(e.target.value)}
                                          className="field-input"
                                          style={{ padding: '5px 8px', fontSize: 12 }}
                                        />
                                      </label>
                                    </div>
                                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                                      <button
                                        type="button"
                                        onClick={() => setItemEmEdicao(null)}
                                        className="btn-outline"
                                        style={{ padding: '3px 8px', fontSize: 11 }}
                                      >
                                        Cancelar
                                      </button>
                                      <button
                                        type="button"
                                        disabled={salvandoEste}
                                        onClick={() => salvarEdicaoItem(ped, idx)}
                                        className="btn-primary"
                                        style={{ padding: '3px 10px', fontSize: 11 }}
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
                                      alignItems: 'center',
                                      gap: 8
                                    }}
                                  >
                                    <div style={{ fontSize: 12 }}>
                                      <strong>
                                        {item.quantidade}x {item.produto_nome}
                                      </strong>
                                      {item.observacao && (
                                        <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
                                          Obs.: {item.observacao}
                                        </div>
                                      )}
                                    </div>

                                    {!bloqueado && (
                                      <div style={{ display: 'flex', gap: 4 }}>
                                        <button
                                          type="button"
                                          disabled={salvandoEste}
                                          onClick={() => iniciarEdicaoItem(ped.id, idx, item)}
                                          className="btn-outline"
                                          style={{ padding: '3px 7px', fontSize: 11 }}
                                        >
                                          Editar
                                        </button>
                                        <button
                                          type="button"
                                          disabled={salvandoEste || itensPedido.length <= 1}
                                          onClick={() => removerItem(ped, idx)}
                                          className="btn-danger-outline"
                                          style={{ padding: '3px 7px', fontSize: 11 }}
                                        >
                                          Remover
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: 'var(--text-body)',
                          textAlign: 'right'
                        }}
                      >
                        {ped.getTotalFormatado
                          ? ped.getTotalFormatado()
                          : `R$ ${Number(ped.calcularTotal()).toFixed(2).replace('.', ',')}`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>
          )}
        </div>
      )}
    </section>
  );
}
