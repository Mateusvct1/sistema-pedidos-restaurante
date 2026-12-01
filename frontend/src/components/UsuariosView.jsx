import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { Usuario } from '../models/Usuario';

const PERFIS = ['GERENTE', 'ATENDENTE', 'COZINHEIRO'];

export default function UsuariosView({ token, usuario, onAtualizarUsuario }) {
  const [usuarios, setUsuarios] = useState([]);
  const [editandoId, setEditandoId] = useState(null);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [perfil, setPerfil] = useState('ATENDENTE');
  const [ativo, setAtivo] = useState(true);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregarUsuarios = useCallback(async () => {
    setErro('');
    try {
      const dados = await apiRequest('/api/usuarios', { token });
      const lista = Array.isArray(dados) ? dados : dados.usuarios || [];
      setUsuarios(lista.map((u) => new Usuario(u)));
    } catch (err) {
      setErro(err.message);
    }
  }, [token]);

  useEffect(() => {
    let montado = true;

    async function buscarInicial() {
      setErro('');
      try {
        const dados = await apiRequest('/api/usuarios', { token });
        if (montado) {
          const lista = Array.isArray(dados) ? dados : dados.usuarios || [];
          setUsuarios(lista.map((u) => new Usuario(u)));
        }
      } catch (err) {
        if (montado) {
          setErro(err.message);
        }
      }
    }

    buscarInicial();

    return () => {
      montado = false;
    };
  }, [token]);

  function limparFormulario() {
    setEditandoId(null);
    setNome('');
    setEmail('');
    setSenha('');
    setPerfil('ATENDENTE');
    setAtivo(true);
  }

  function handleEditar(usr) {
    setAviso('');
    setErro('');
    setEditandoId(usr.id);
    setNome(usr.nome);
    setEmail(usr.email);
    setSenha('');
    setPerfil(usr.perfil);
    setAtivo(usr.ativo);
  }

  async function handleSalvar(e) {
    e.preventDefault();
    setErro('');
    setAviso('');
    setSalvando(true);

    const payload = {
      nome: nome.trim(),
      email: email.trim(),
      perfil,
      ativo
    };
    if (senha.trim()) {
      payload.senha = senha.trim();
    }

    try {
      if (editandoId) {
        const respostaAtualizada = await apiRequest(`/api/usuarios/${editandoId}`, {
          method: 'PUT',
          token,
          body: payload
        });
        setAviso('Utilizador atualizado com sucesso.');
        if (usuario && Number(editandoId) === Number(usuario.id) && typeof onAtualizarUsuario === 'function') {
          const dadosUsuario = respostaAtualizada?.usuario || respostaAtualizada || {};
          onAtualizarUsuario(
            new Usuario({
              id: dadosUsuario.id ?? usuario.id,
              nome: dadosUsuario.nome ?? payload.nome,
              email: dadosUsuario.email ?? payload.email,
              perfil: dadosUsuario.perfil ?? payload.perfil,
              ativo: dadosUsuario.ativo ?? payload.ativo
            })
          );
        }
      } else {
        if (!payload.senha) {
          setErro('Informe uma senha para o novo utilizador.');
          setSalvando(false);
          return;
        }
        await apiRequest('/api/usuarios', {
          method: 'POST',
          token,
          body: payload
        });
        setAviso('Utilizador cadastrado com sucesso.');
      }
      limparFormulario();
      await carregarUsuarios();
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  }

  async function handleRemover(id) {
    setErro('');
    setAviso('');
    try {
      await apiRequest(`/api/usuarios/${id}`, {
        method: 'DELETE',
        token
      });
      if (editandoId === id) limparFormulario();
      setAviso('Utilizador removido.');
      await carregarUsuarios();
    } catch (err) {
      setErro(err.message);
    }
  }

  return (
    <section>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24, alignItems: 'start' }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: 28 }}>Usuários</h1>
          <p style={{ margin: '0 0 18px', color: '#6b7280', fontSize: 14 }}>
            Gerencie funcionários e perfis de acesso. Apenas o gerente acessa esta funcionalidade.
          </p>

          {erro && <p style={{ color: '#b91c1c', fontSize: 14 }}>{erro}</p>}
          {aviso && <p style={{ color: '#0e6a66', fontSize: 14 }}>{aviso}</p>}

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
                  <th style={{ padding: '12px 16px' }}>Nome</th>
                  <th style={{ padding: '12px 16px' }}>E-mail</th>
                  <th style={{ padding: '12px 16px' }}>Perfil</th>
                  <th style={{ padding: '12px 16px' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: 20, color: '#6b7280' }}>
                      Nenhum utilizador carregado (verifique se a rota GET /api/usuarios existe no backend).
                    </td>
                  </tr>
                ) : (
                  usuarios.map((usr) => (
                    <tr key={usr.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '14px 16px', fontWeight: 500 }}>{usr.nome}</td>
                      <td style={{ padding: '14px 16px', color: '#4b5563' }}>{usr.email}</td>
                      <td style={{ padding: '14px 16px' }}>
                        <span
                          style={{
                            backgroundColor: '#e6f2f1',
                            color: '#0e6a66',
                            padding: '3px 10px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 600
                          }}
                        >
                          {usr.getDescricaoPerfil()}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => handleEditar(usr)}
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
                          onClick={() => handleRemover(usr.id)}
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
                  ))
                )}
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
            {editandoId ? 'Editar usuário' : 'Novo usuário'}
          </h2>

          <form onSubmit={handleSalvar} style={{ display: 'grid', gap: 14 }}>
            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>
              Nome
              <input
                type="text"
                placeholder="Ex.: Maria Souza"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #d1d5db' }}
              />
            </label>

            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>
              E-mail
              <input
                type="email"
                placeholder="maria@restaurante.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #d1d5db' }}
              />
            </label>

            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>
              Perfil
              <select
                value={perfil}
                onChange={(e) => setPerfil(e.target.value)}
                style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #d1d5db' }}
              >
                {PERFIS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </label>

            <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600 }}>
              {editandoId ? 'Nova senha (opcional)' : 'Senha'}
              <input
                type="password"
                placeholder="••••••"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required={!editandoId}
                style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #d1d5db' }}
              />
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 500 }}>
              <input
                type="checkbox"
                checked={ativo}
                onChange={(e) => setAtivo(e.target.checked)}
              />
              Usuário ativo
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
              {salvando ? 'Salvando...' : 'Salvar usuário'}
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
