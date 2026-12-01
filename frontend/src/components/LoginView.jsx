export default function LoginView({
  email,
  setEmail,
  senha,
  setSenha,
  onSubmit,
  erro,
  carregando,
  onAbrirCardapio
}) {
  return (
    <div className="login-layout">
      <aside className="login-aside">
        <div style={{ fontWeight: 700, fontSize: 18, letterSpacing: '-0.01em' }}>
          Sistema de Pedidos
        </div>

        <div style={{ maxWidth: 440 }}>
          <h1 className="login-title">Todos os pedidos em um só lugar</h1>
          <p
            style={{
              margin: 0,
              fontSize: 16,
              lineHeight: 1.6,
              color: 'var(--primary-text-light)'
            }}
          >
            Atendente, cozinha e gerente acompanham cada pedido do início ao fim, sem papel e sem recado perdido.
          </p>
        </div>

        <div style={{ fontSize: 12, color: 'var(--primary-muted-light)' }}>
        </div>
      </aside>

      <main className="login-main">
        <div className="login-card">
          <h2
            style={{
              margin: '0 0 6px',
              fontSize: 24,
              fontWeight: 700,
              color: 'var(--text-main)',
              letterSpacing: '-0.01em'
            }}
          >
            Entrar
          </h2>
          <p style={{ margin: '0 0 26px', fontSize: 14, color: 'var(--text-muted)' }}>
            Use seu e-mail e senha de funcionário.
          </p>

          <form onSubmit={onSubmit} style={{ display: 'grid', gap: 18 }}>
            <label className="field-label">
              E-mail
              <input
                type="email"
                placeholder="gerente@restaurante.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="field-input"
                style={{ padding: '11px 14px', borderColor: 'var(--input-border)' }}
              />
            </label>

            <label className="field-label">
              Senha
              <input
                type="password"
                placeholder="senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                className="field-input"
                style={{ padding: '11px 14px', borderColor: 'var(--input-border)' }}
              />
            </label>

            {erro && (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--danger-text)' }}>
                {erro}
              </p>
            )}

            <button
              type="submit"
              disabled={carregando}
              className="btn-primary"
              style={{ marginTop: 2, width: '100%', padding: '12px 16px' }}
            >
              {carregando ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          {onAbrirCardapio && (
            <button
              type="button"
              onClick={onAbrirCardapio}
              className="btn-secondary-soft"
              style={{ marginTop: 14, width: '100%', textAlign: 'center' }}
            >
              Consultar cardápio (Cliente)
            </button>
          )}

          <p
            style={{
              margin: '20px 0 0',
              fontSize: 12,
              color: 'var(--text-muted)',
              lineHeight: 1.5
            }}
          >
            Insira seu e-mail e senha de usuário
          </p>
        </div>
      </main>
    </div>
  );
}
