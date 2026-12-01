import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { Produto } from '../models/Produto';

export default function CardapioClienteView({ onAbrirLogin }) {
  const [produtos, setProdutos] = useState([]);
  const [busca, setBusca] = useState('');
  const [categoriaSelecionada, setCategoriaSelecionada] = useState('TODAS');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;

    async function buscarCardapio() {
      setErro('');
      setCarregando(true);
      try {
        let dados;
        try {
          dados = await apiRequest('/api/produtos/cardapio');
        } catch {
          dados = await apiRequest('/api/produtos');
        }
        if (!ativo) {
          return;
        }
        const lista = Array.isArray(dados)
          ? dados
          : Array.isArray(dados?.produtos)
            ? dados.produtos
            : [];
        setProdutos(lista.map((p) => new Produto(p)));
      } catch (err) {
        if (ativo) {
          setErro(err.message || 'Não foi possível carregar o cardápio.');
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    buscarCardapio();

    return () => {
      ativo = false;
    };
  }, []);

  const categorias = ['TODAS', ...new Set(produtos.map((p) => p.categoria).filter(Boolean))];

  const filtrados = produtos.filter((p) => {
    const bateCategoria =
      categoriaSelecionada === 'TODAS' || p.categoria === categoriaSelecionada;
    const termo = busca.trim().toLowerCase();
    const bateBusca =
      !termo ||
      String(p.nome || '').toLowerCase().includes(termo) ||
      String(p.descricao || '').toLowerCase().includes(termo);
    return bateCategoria && bateBusca;
  });

  return (
    <div style={{ minHeight: '100vh' }}>
      <header className="app-header">
        <div className="app-brand">Sistema de Pedidos</div>

        <div className="app-user-bar">
          <button type="button" onClick={onAbrirLogin} className="btn-primary" style={{ padding: '7px 14px', fontSize: 13 }}>
            Entrar (Funcionários)
          </button>
        </div>
      </header>

      <main className="app-main">
        <div className="page-header">
          <div>
            <h1 className="page-title">Cardápio</h1>
            <p className="page-subtitle">
              Confira os itens disponíveis, categorias, descrições e preços.
            </p>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 20, display: 'grid', gap: 14 }}>
          <div className="form-2col">
            <label className="field-label">
              Buscar item
              <input
                type="text"
                placeholder="Ex.: Hambúrguer, suco, sobremesa..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="field-input"
              />
            </label>

            <label className="field-label">
              Categoria
              <select
                value={categoriaSelecionada}
                onChange={(e) => setCategoriaSelecionada(e.target.value)}
                className="field-input"
              >
                {categorias.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'TODAS' ? 'Todas as categorias' : cat}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {erro && (
          <p style={{ color: 'var(--danger-text)', fontSize: 14, marginBottom: 14 }}>
            {erro}
          </p>
        )}

        {carregando ? (
          <div className="card" style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            Carregando cardápio...
          </div>
        ) : filtrados.length === 0 ? (
          <div className="card" style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            Nenhum item encontrado no cardápio.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: 16
            }}
          >
            {filtrados.map((prod) => (
              <article
                key={prod.id}
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 8
                    }}
                  >
                    {prod.categoria && (
                      <span className="badge-perfil">{prod.categoria}</span>
                    )}
                    <strong style={{ color: 'var(--primary)', fontSize: 16 }}>
                      {prod.getPrecoFormatado()}
                    </strong>
                  </div>

                  <h2 style={{ margin: '0 0 6px', fontSize: 18, color: 'var(--text-body)' }}>
                    {prod.nome}
                  </h2>

                  {prod.descricao && (
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                      {prod.descricao}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
