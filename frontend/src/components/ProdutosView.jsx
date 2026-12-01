import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { Produto } from '../models/Produto';

const CATEGORIAS = ['Prato', 'Entrada', 'Bebida', 'Sobremesa'];

export default function ProdutosView({ token }) {
  const [produtos, setProdutos] = useState([]);
  const [editandoId, setEditandoId] = useState(null);
  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState('Prato');
  const [preco, setPreco] = useState('');
  const [descricao, setDescricao] = useState('');
  const [disponivel, setDisponivel] = useState(true);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregarProdutos = useCallback(async () => {
    setErro('');
    try {
      const dados = await apiRequest('/api/produtos', { token });
      setProdutos(dados.map((p) => new Produto(p)));
    } catch (err) {
      setErro(err.message);
    }
  }, [token]);

  useEffect(() => {
    let ativo = true;

    async function buscarInicial() {
      setErro('');
      try {
        const dados = await apiRequest('/api/produtos', { token });
        if (ativo) {
          setProdutos(dados.map((p) => new Produto(p)));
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

  function limparFormulario() {
    setEditandoId(null);
    setNome('');
    setCategoria('Prato');
    setPreco('');
    setDescricao('');
    setDisponivel(true);
  }

  function handleEditar(produto) {
    setEditandoId(produto.id);
    setNome(produto.nome);
    setCategoria(produto.categoria);
    setPreco(String(produto.preco));
    setDescricao(produto.descricao);
    setDisponivel(produto.disponivel);
  }

  async function handleRemover(id) {
    setErro('');
    try {
      await apiRequest(`/api/produtos/${id}`, { method: 'DELETE', token });
      if (editandoId === id) limparFormulario();
      await carregarProdutos();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function handleSalvar(e) {
    e.preventDefault();
    setErro('');
    setSalvando(true);

    const precoNumerico = Number(String(preco).replace(',', '.'));
    const model = new Produto({
      id: editandoId,
      nome,
      categoria,
      preco: precoNumerico,
      descricao,
      disponivel
    });

    try {
      if (editandoId) {
        await apiRequest(`/api/produtos/${editandoId}`, {
          method: 'PUT',
          token,
          body: model.toPayload()
        });
      } else {
        await apiRequest('/api/produtos', {
          method: 'POST',
          token,
          body: model.toPayload()
        });
      }
      limparFormulario();
      await carregarProdutos();
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 330px', gap: 24, alignItems: 'start' }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: 28 }}>Produtos</h1>
          <p style={{ margin: '0 0 18px', color: '#6b7280', fontSize: 14 }}>
            Cadastre, edite ou remova os itens do cardápio. Só o gerente acessa esta tela.
          </p>

          {erro && <p style={{ color: '#b91c1c' }}>{erro}</p>}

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
                  <th style={{ padding: '12px 16px' }}>Produto</th>
                  <th style={{ padding: '12px 16px' }}>Categoria</th>
                  <th style={{ padding: '12px 16px' }}>Preço</th>
                  <th style={{ padding: '12px 16px' }}>Situação</th>
                  <th style={{ padding: '12px 16px' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {produtos.map((produto) => (
                  <tr key={produto.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '14px 16px', fontWeight: 500 }}>{produto.nome}</td>
                    <td style={{ padding: '14px 16px' }}>
                      <span
                        style={{
                          backgroundColor: '#eef2ff',
                          color: '#3730a3',
                          padding: '3px 10px',
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 500
                        }}
                      >
                        {produto.categoria}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>{produto.getPrecoFormatado()}</td>
                    <td style={{ padding: '14px 16px' }}>
                      <span
                        style={{
                          backgroundColor: produto.disponivel ? '#dcfce7' : '#f3f4f6',
                          color: produto.disponivel ? '#166534' : '#6b7280',
                          padding: '3px 10px',
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 500
                        }}
                      >
                        {produto.disponivel ? 'Disponível' : 'Indisponível'}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => handleEditar(produto)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          border: '1px solid #d1d5db',
                          backgroundColor: '#ffffff',
                          cursor: 'pointer',
                          fontSize: 13
                        }}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemover(produto.id)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          border: '1px solid #fecaca',
                          backgroundColor: '#ffffff',
                          color: '#dc2626',
                          cursor: 'pointer',
                          fontSize: 13
                        }}
                      >
                        Remover
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <aside
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e5e7eb',
            borderRadius: 12,
            padding: 20
          }}
        >
          <h2 style={{ margin: '0 0 14px', fontSize: 18 }}>
            {editandoId ? 'Editar produto' : 'Novo produto'}
          </h2>

          <form onSubmit={handleSalvar} style={{ display: 'grid', gap: 14 }}>
            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>
              Nome
              <input
                type="text"
                placeholder="Ex.: Baião de dois"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #d1d5db' }}
              />
            </label>

            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>
              Categoria
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #d1d5db' }}
              >
                {CATEGORIAS.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </label>

            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>
              Preço (R$)
              <input
                type="text"
                placeholder="0,00"
                value={preco}
                onChange={(e) => setPreco(e.target.value)}
                required
                style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #d1d5db' }}
              />
            </label>

            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>
              Descrição
              <input
                type="text"
                placeholder="Opcional"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #d1d5db' }}
              />
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={disponivel}
                onChange={(e) => setDisponivel(e.target.checked)}
              />
              Disponível no cardápio
            </label>

            <button
              type="submit"
              disabled={salvando}
              style={{
                backgroundColor: '#0e6a66',
                color: '#ffffff',
                border: 'none',
                borderRadius: 8,
                padding: '11px 14px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {salvando ? 'Salvando...' : 'Salvar produto'}
            </button>

            {editandoId && (
              <button
                type="button"
                onClick={limparFormulario}
                style={{
                  backgroundColor: '#ffffff',
                  color: '#374151',
                  border: '1px solid #d1d5db',
                  borderRadius: 8,
                  padding: '9px 14px',
                  cursor: 'pointer'
                }}
              >
                Cancelar edição
              </button>
            )}
          </form>
        </aside>
      </div>

    </section>
  );
}
