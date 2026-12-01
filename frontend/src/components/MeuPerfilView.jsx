import { useState } from 'react';
import { apiRequest } from '../services/api';
import { Usuario } from '../models/Usuario';

export default function MeuPerfilView({ token, usuario, onAtualizarUsuario }) {
  const [nome, setNome] = useState(usuario?.nome || '');
  const [email, setEmail] = useState(usuario?.email || '');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');


  async function handleSalvar(e) {
    e.preventDefault();
    setErro('');
    setSucesso('');

    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim();

    if (!nomeLimpo || !emailLimpo) {
      setErro('Nome e e-mail são obrigatórios.');
      return;
    }

    if (senha || confirmarSenha) {
      if (senha.length < 6) {
        setErro('A nova senha deve ter pelo menos 6 caracteres.');
        return;
      }
      if (senha !== confirmarSenha) {
        setErro('A confirmação de senha não confere.');
        return;
      }
    }

    setSalvando(true);
    try {
      const payload = {
        nome: nomeLimpo,
        email: emailLimpo
      };
      if (senha.trim()) {
        payload.senha = senha.trim();
      }

      const dados = await apiRequest('/api/usuarios/perfil', {
        method: 'PUT',
        token,
        body: payload
      });

      const usuarioAtualizado = new Usuario({
        id: dados?.id ?? usuario?.id,
        nome: dados?.nome ?? nomeLimpo,
        email: dados?.email ?? emailLimpo,
        perfil: dados?.perfil ?? usuario?.perfil,
        ativo: dados?.ativo ?? usuario?.ativo ?? true
      });

      if (typeof onAtualizarUsuario === 'function') {
        onAtualizarUsuario(usuarioAtualizado);
      }

      setSenha('');
      setConfirmarSenha('');
      setSucesso('Dados do perfil atualizados com sucesso!');
    } catch (err) {
      setErro(err.message || 'Não foi possível atualizar o perfil.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto' }}>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#111827' }}>Meu Perfil</h2>
        <p style={{ margin: '4px 0 0', color: '#6b7280', fontSize: '0.925rem' }}>
          Gerencie suas informações de acesso e dados cadastrais.
        </p>
      </div>

      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: '16px',
            marginBottom: '20px',
            borderBottom: '1px solid #f3f4f6'
          }}
        >
          <div>
            <div style={{ fontWeight: 600, color: '#111827', fontSize: '1.05rem' }}>
              {usuario?.nome || 'Usuário'}
            </div>
            <div style={{ color: '#6b7280', fontSize: '0.875rem' }}>
              {usuario?.email}
            </div>
          </div>

          <span
            style={{
              backgroundColor: '#ecfdf5',
              color: '#065f46',
              border: '1px solid #a7f3d0',
              padding: '4px 12px',
              borderRadius: '999px',
              fontSize: '0.8rem',
              fontWeight: 600
            }}
          >
            {typeof usuario?.getDescricaoPerfil === 'function'
              ? usuario.getDescricaoPerfil()
              : usuario?.perfil}
          </span>
        </div>

        {erro && (
          <div
            style={{
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              padding: '10px 14px',
              borderRadius: '8px',
              marginBottom: '16px',
              fontSize: '0.9rem'
            }}
          >
            {erro}
          </div>
        )}

        {sucesso && (
          <div
            style={{
              backgroundColor: '#ecfdf5',
              border: '1px solid #a7f3d0',
              color: '#065f46',
              padding: '10px 14px',
              borderRadius: '8px',
              marginBottom: '16px',
              fontSize: '0.9rem'
            }}
          >
            {sucesso}
          </div>
        )}

        <form onSubmit={handleSalvar} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label
              htmlFor="perfil-nome"
              style={{ display: 'block', marginBottom: '6px', fontWeight: 500, color: '#374151', fontSize: '0.9rem' }}
            >
              Nome completo
            </label>
            <input
              id="perfil-nome"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Seu nome"
              required
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                fontSize: '0.95rem',
                color: '#111827'
              }}
            />
          </div>

          <div>
            <label
              htmlFor="perfil-email"
              style={{ display: 'block', marginBottom: '6px', fontWeight: 500, color: '#374151', fontSize: '0.9rem' }}
            >
              E-mail de acesso
            </label>
            <input
              id="perfil-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seuemail@restaurante.com"
              required
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                fontSize: '0.95rem',
                color: '#111827'
              }}
            />
          </div>

          <div
            style={{
              borderTop: '1px solid #f3f4f6',
              paddingTop: '16px',
              marginTop: '4px'
            }}
          >
            <p style={{ margin: '0 0 12px', fontSize: '0.85rem', color: '#6b7280' }}>
              Alterar senha (deixe em branco caso não queira modificá-la)
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label
                  htmlFor="perfil-senha"
                  style={{ display: 'block', marginBottom: '6px', fontWeight: 500, color: '#374151', fontSize: '0.9rem' }}
                >
                  Nova senha
                </label>
                <input
                  id="perfil-senha"
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    fontSize: '0.95rem',
                    color: '#111827'
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="perfil-confirmar-senha"
                  style={{ display: 'block', marginBottom: '6px', fontWeight: 500, color: '#374151', fontSize: '0.9rem' }}
                >
                  Confirmar nova senha
                </label>
                <input
                  id="perfil-confirmar-senha"
                  type="password"
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  placeholder="••••••••"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #d1d5db',
                    fontSize: '0.95rem',
                    color: '#111827'
                  }}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button
              type="button"
              onClick={() => {
                setNome(usuario?.nome || '');
                setEmail(usuario?.email || '');
                setSenha('');
                setConfirmarSenha('');
                setErro('');
                setSucesso('');
              }}
              disabled={salvando}
              style={{
                padding: '10px 16px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                backgroundColor: '#ffffff',
                color: '#374151',
                fontWeight: 500,
                cursor: salvando ? 'not-allowed' : 'pointer'
              }}
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={salvando}
              style={{
                padding: '10px 20px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#115e59',
                color: '#ffffff',
                fontWeight: 600,
                cursor: salvando ? 'not-allowed' : 'pointer',
                opacity: salvando ? 0.7 : 1
              }}
            >
              {salvando ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
