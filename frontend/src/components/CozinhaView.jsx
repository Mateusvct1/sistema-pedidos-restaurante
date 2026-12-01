import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { Pedido } from '../models/Pedido';

export default function CozinhaView({ token }) {
  const [pedidos, setPedidos] = useState([]);
  const [erro, setErro] = useState('');
  const [atualizandoId, setAtualizandoId] = useState(null);

  const carregarPedidos = useCallback(async () => {
    setErro('');
    try {
      const dados = await apiRequest('/api/pedidos', { token });
      setPedidos(dados.map((p) => new Pedido(p)));
    } catch (err) {
      setErro(err.message);
    }
  }, [token]);

  useEffect(() => {
    let ativo = true;

    async function buscarInicial() {
      setErro('');
      try {
        const dados = await apiRequest('/api/pedidos', { token });
        if (ativo) {
          setPedidos(dados.map((p) => new Pedido(p)));
        }
      } catch (err) {
        if (ativo) {
          setErro(err.message);
        }
      }
    }

    buscarInicial();

    return () => {
      ativo = false;
    };
  }, [token]);

  useEffect(() => {
    const intervalo = setInterval(() => {
      if (!document.hidden) carregarPedidos();
    }, 8000);
    return () => clearInterval(intervalo);
  }, [carregarPedidos]);

  async function handleAvancar(pedido) {
    setErro('');
    setAtualizandoId(pedido.id);
    try {
      await apiRequest(`/api/pedidos/${pedido.id}/avancar-status`, {
        method: 'PATCH',
        token
      });
      await carregarPedidos();
    } catch (err) {
      setErro(err.message);
    } finally {
      setAtualizandoId(null);
    }
  }

  const recebidos = pedidos.filter((p) => p.status === 'RECEBIDO');
  const emPreparo = pedidos.filter((p) => p.status === 'EM_PREPARO');
  const prontos = pedidos.filter((p) => p.status === 'PRONTO');

  const colunas = [
    {
      titulo: 'Recebidos',
      lista: recebidos,
      acaoLabel: 'Iniciar preparo',
      btnBg: '#fae8be',
      btnColor: '#5c4312',
      podeAvancar: true
    },
    {
      titulo: 'Em preparo',
      lista: emPreparo,
      acaoLabel: 'Marcar como pronto',
      btnBg: '#d8f3dc',
      btnColor: '#1b4332',
      podeAvancar: true
    },
    {
      titulo: 'Prontos',
      lista: prontos,
      acaoLabel: null,
      btnBg: null,
      btnColor: null,
      podeAvancar: false
    }
  ];

  return (
    <section>
      <h1 style={{ margin: '0 0 4px', fontSize: 28 }}>Cozinha</h1>
      <p style={{ margin: '0 0 20px', color: '#6b7280', fontSize: 14 }}>
        Os pedidos novos aparecem aqui assim que o atendente enviar.
      </p>

      {erro && <p style={{ color: '#b91c1c' }}>{erro}</p>}

      <div className="kanban-grid">
        {colunas.map((col) => (
          <div key={col.titulo}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <strong style={{ fontSize: 15 }}>{col.titulo}</strong>
              <span
                style={{
                  backgroundColor: '#e5e7eb',
                  color: '#374151',
                  borderRadius: 999,
                  padding: '2px 8px',
                  fontSize: 12,
                  fontWeight: 600
                }}
              >
                {col.lista.length}
              </span>
            </div>

            <div style={{ display: 'grid', gap: 14 }}>
              {col.lista.map((pedido) => (
                <article
                  key={pedido.id}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: 12,
                    padding: 16
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <strong style={{ fontSize: 15 }}>
                      #{pedido.numero_dia ?? pedido.id} · {pedido.mesa}
                    </strong>
                    <span style={{ fontSize: 12, color: '#6b7280' }}>
                      {pedido.getHorarioFormatado()}
                    </span>
                  </div>

                  <ul style={{ margin: '0 0 16px', paddingLeft: 18, fontSize: 14, color: '#1f2937' }}>
                    {pedido.itens.map((item, idx) => (
                      <li key={item.id || idx} style={{ marginBottom: 4 }}>
                        {item.quantidade} {item.produto_nome}
                      </li>
                    ))}
                  </ul>

                  {col.podeAvancar ? (
                    <button
                      type="button"
                      disabled={atualizandoId === pedido.id}
                      onClick={() => handleAvancar(pedido)}
                      style={{
                        width: '100%',
                        backgroundColor: col.btnBg,
                        color: col.btnColor,
                        border: 'none',
                        borderRadius: 8,
                        padding: '10px 12px',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer'
                      }}
                    >
                      {atualizandoId === pedido.id ? 'Atualizando...' : col.acaoLabel}
                    </button>
                  ) : (
                    <div style={{ textAlign: 'center', fontSize: 12, color: '#6b7280', padding: '8px 0' }}>
                      Aguardando o atendente entregar
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        ))}
      </div>

    </section>
  );
}
