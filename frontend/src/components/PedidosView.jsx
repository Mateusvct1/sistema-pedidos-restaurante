import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { Pedido } from '../models/Pedido';

const FILTROS = [
  { key: 'TODOS', label: 'Todos' },
  { key: 'RECEBIDO', label: 'Recebido' },
  { key: 'EM_PREPARO', label: 'Em preparo' },
  { key: 'PRONTO', label: 'Pronto' },
  { key: 'ENTREGUE', label: 'Entregue' }
];

function badgeStyle(status) {
  if (status === 'PRONTO') return { backgroundColor: '#dcfce7', color: '#166534' };
  if (status === 'EM_PREPARO') return { backgroundColor: '#fef3c7', color: '#92400e' };
  if (status === 'RECEBIDO') return { backgroundColor: '#e0e7ff', color: '#3730a3' };
  return { backgroundColor: '#f3f4f6', color: '#374151' };
}

export default function PedidosView({ token, usuario, onIrNovoPedido }) {
  const [pedidos, setPedidos] = useState([]);
  const [filtro, setFiltro] = useState('TODOS');
  const [carregando, setCarregando] = useState(true);
  const [atualizandoId, setAtualizandoId] = useState(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [finalizando, setFinalizando] = useState(false);

  const carregarPedidos = useCallback(async () => {
    setErro('');
    setCarregando(true);
    try {
      const dados = await apiRequest('/api/pedidos', { token });
      const lista = Array.isArray(dados) ? dados : Array.isArray(dados?.pedidos) ? dados.pedidos : [];
      setPedidos(lista.map((p) => new Pedido(p)));
    } catch (err) {
      setErro(err.message || 'Erro ao carregar pedidos.');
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
        const dados = await apiRequest('/api/pedidos', { token });
        if (!ativo) {
          return;
        }
        const lista = Array.isArray(dados) ? dados : Array.isArray(dados?.pedidos) ? dados.pedidos : [];
        setPedidos(lista.map((p) => new Pedido(p)));
      } catch (err) {
        if (ativo) {
          setErro(err.message || 'Erro ao carregar pedidos.');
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

  useEffect(() => {
    const intervalo = setInterval(async () => {
      if (document.hidden) return;
      try {
        const dados = await apiRequest('/api/pedidos', { token });
        const lista = Array.isArray(dados) ? dados : Array.isArray(dados?.pedidos) ? dados.pedidos : [];
        setPedidos(lista.map((p) => new Pedido(p)));
      } catch {
        // falha pontual de rede: mantém a lista atual até a próxima tentativa
      }
    }, 8000);
    return () => clearInterval(intervalo);
  }, [token]);

  async function handleMarcarEntregue(pedido) {
    setErro('');
    setAtualizandoId(pedido.id);
    try {
      await apiRequest(`/api/pedidos/${pedido.id}/avancar-status`, {
        method: 'PATCH',
        token
      });
      await carregarPedidos();
    } catch (err) {
      setErro(err.message || 'Erro ao atualizar status.');
    } finally {
      setAtualizandoId(null);
    }
  }

  async function handleFinalizarDia() {
    if (!window.confirm('Finalizar o dia? Todos os pedidos entregues serão arquivados e saem das telas, mas continuam guardados no banco. Só é possível se não houver pedidos em andamento.')) return;
    setErro('');
    setAviso('');
    setFinalizando(true);
    try {
      const resultado = await apiRequest('/api/pedidos/finalizar-dia', { method: 'POST', token });
      const total = Number(resultado?.totalVendas || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
      });
      setAviso(`Dia finalizado: ${resultado.pedidosArquivados} pedido(s) arquivado(s). Total vendido: ${total}.`);
      await carregarPedidos();
    } catch (err) {
      setErro(err.message || 'Não foi possível finalizar o dia.');
    } finally {
      setFinalizando(false);
    }
  }

  const filtrados = pedidos.filter((p) => (filtro === 'TODOS' ? true : p.status === filtro));

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: 28 }}>Pedidos</h1>
          <p style={{ margin: 0, color: '#6b7280', fontSize: 14 }}>
            Acompanhe o status de cada pedido em tempo real.
          </p>
        </div>

        {usuario.finalizarDia() && (
          <button
            type="button"
            disabled={finalizando}
            onClick={handleFinalizarDia}
            className="btn-primary"
            style={{ padding: '10px 16px' }}
          >
            {finalizando ? 'Finalizando...' : 'Finalizar dia'}
          </button>
        )}

        {usuario.registrarPedido() && (
          <button
            type="button"
            onClick={onIrNovoPedido}
            style={{
              backgroundColor: '#0e6a66',
              color: '#ffffff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 16px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Novo pedido
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        {FILTROS.map((f) => {
          const ativo = filtro === f.key;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => setFiltro(f.key)}
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                border: ativo ? '1px solid #0e6a66' : '1px solid #d1d5db',
                backgroundColor: ativo ? '#0e6a66' : '#ffffff',
                color: ativo ? '#ffffff' : '#374151',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer'
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {erro && <p style={{ color: '#b91c1c', marginBottom: 12 }}>{erro}</p>}
      {aviso && <p style={{ color: '#166534', marginBottom: 12 }}>{aviso}</p>}

      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e5e7eb',
          borderRadius: 12,
          overflowX: 'auto'
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 14 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #e5e7eb', color: '#6b7280', fontSize: 12 }}>
              <th style={{ padding: '12px 16px' }}>Nº</th>
              <th style={{ padding: '12px 16px' }}>Mesa</th>
              <th style={{ padding: '12px 16px' }}>Itens</th>
              <th style={{ padding: '12px 16px' }}>Horário</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
              <th style={{ padding: '12px 16px' }}>Ação</th>
            </tr>
          </thead>
          <tbody>
            {carregando ? (
              <tr>
                <td colSpan={6} style={{ padding: 20, color: '#6b7280' }}>Carregando pedidos...</td>
              </tr>
            ) : filtrados.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: 20, color: '#6b7280' }}>Nenhum pedido encontrado.</td>
              </tr>
            ) : (
              filtrados.map((pedido) => {
                const podeEntregar = usuario.marcarEntregue(pedido);
                return (
                  <tr key={pedido.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '14px 16px', fontWeight: 600 }}>#{pedido.numero_dia ?? pedido.id}</td>
                    <td style={{ padding: '14px 16px' }}>{pedido.mesa}</td>
                    <td style={{ padding: '14px 16px' }}>{pedido.getResumoItensTexto()}</td>
                    <td style={{ padding: '14px 16px', color: '#6b7280' }}>{pedido.getHorarioFormatado()}</td>
                    <td style={{ padding: '14px 16px' }}>
                      <span
                        style={{
                          ...badgeStyle(pedido.status),
                          padding: '4px 10px',
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 600
                        }}
                      >
                        {pedido.getDescricaoStatus()}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <button
                        type="button"
                        disabled={!podeEntregar || atualizandoId === pedido.id}
                        onClick={() => handleMarcarEntregue(pedido)}
                        style={{
                          padding: '7px 12px',
                          borderRadius: 8,
                          border: podeEntregar ? '1px solid #0e6a66' : '1px solid #e5e7eb',
                          backgroundColor: '#ffffff',
                          color: podeEntregar ? '#0e6a66' : '#9ca3af',
                          fontWeight: 600,
                          fontSize: 13,
                          cursor: podeEntregar ? 'pointer' : 'not-allowed'
                        }}
                      >
                        {atualizandoId === pedido.id ? 'Atualizando...' : 'Marcar como entregue'}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

    </section>
  );
}
