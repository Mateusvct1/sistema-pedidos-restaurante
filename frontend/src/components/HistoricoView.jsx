import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarDia(dia) {
  const [ano, mes, d] = String(dia).split('-');
  return `${d}/${mes}/${ano}`;
}

export default function HistoricoView({ token }) {
  const [dias, setDias] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [diaAberto, setDiaAberto] = useState(null);
  const [pedidosDoDia, setPedidosDoDia] = useState([]);
  const [carregandoDia, setCarregandoDia] = useState(false);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      try {
        const dados = await apiRequest('/api/pedidos/historico', { token });
        if (ativo) setDias(dados);
      } catch (err) {
        if (ativo) setErro(err.message);
      } finally {
        if (ativo) setCarregando(false);
      }
    }
    carregar();
    return () => {
      ativo = false;
    };
  }, [token]);

  async function alternarDia(dia) {
    if (diaAberto === dia) {
      setDiaAberto(null);
      setPedidosDoDia([]);
      return;
    }

    setErro('');
    setDiaAberto(dia);
    setPedidosDoDia([]);
    setCarregandoDia(true);
    try {
      const dados = await apiRequest(`/api/pedidos/historico/${dia}`, { token });
      setPedidosDoDia(dados);
    } catch (err) {
      setErro(err.message);
      setDiaAberto(null);
    } finally {
      setCarregandoDia(false);
    }
  }

  const totalGeral = dias.reduce((soma, d) => soma + d.total_vendido, 0);

  return (
    <section>
      <div className="page-header">
        <div>
          <h2 className="page-title">Histórico</h2>
          <p className="page-subtitle">Dias finalizados, pedidos arquivados e total vendido.</p>
        </div>
      </div>

      {erro && (
        <p role="alert" style={{ color: 'var(--danger, #b91c1c)', marginBottom: 12 }}>
          {erro}
        </p>
      )}

      {carregando ? (
        <p>Carregando...</p>
      ) : dias.length === 0 ? (
        <div className="card">
          <p style={{ margin: 0 }}>
            Nenhum dia finalizado ainda. Use <strong>Finalizar dia</strong> na tela de pedidos para
            arquivar os pedidos entregues.
          </p>
        </div>
      ) : (
        <>
          <div className="card" style={{ marginBottom: 16 }}>
            <strong>Total vendido ({dias.length} {dias.length === 1 ? 'dia' : 'dias'}): </strong>
            {formatarMoeda(totalGeral)}
          </div>

          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Dia</th>
                  <th>Pedidos</th>
                  <th>Total vendido</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {dias.map((d) => {
                  const aberto = diaAberto === d.dia;
                  return [
                    <tr key={d.dia}>
                      <td style={{ fontWeight: 600 }}>{formatarDia(d.dia)}</td>
                      <td>{d.total_pedidos}</td>
                      <td>{formatarMoeda(d.total_vendido)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-outline"
                          aria-expanded={aberto}
                          onClick={() => alternarDia(d.dia)}
                        >
                          {aberto ? 'Ocultar pedidos' : 'Ver pedidos'}
                        </button>
                      </td>
                    </tr>,
                    aberto && (
                      <tr key={`${d.dia}-detalhe`}>
                        <td colSpan={4} style={{ background: 'var(--bg-soft, #f8fafc)' }}>
                          {carregandoDia ? (
                            <p style={{ margin: 0 }}>Carregando pedidos...</p>
                          ) : (
                            pedidosDoDia.map((p) => (
                              <div
                                key={p.id}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  gap: 16,
                                  padding: '8px 0',
                                  borderBottom: '1px solid var(--border-color)'
                                }}
                              >
                                <div>
                                  <strong>
                                    #{p.numero_dia ?? p.id} · {p.mesa}
                                  </strong>
                                  {p.nome_cliente ? ` · ${p.nome_cliente}` : ''}
                                  <div style={{ fontSize: 13, opacity: 0.8 }}>
                                    {p.itens
                                      .map((i) => `${i.quantidade}x ${i.produto_nome}`)
                                      .join(', ')}
                                  </div>
                                </div>
                                <strong>{formatarMoeda(p.total)}</strong>
                              </div>
                            ))
                          )}
                        </td>
                      </tr>
                    )
                  ];
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
