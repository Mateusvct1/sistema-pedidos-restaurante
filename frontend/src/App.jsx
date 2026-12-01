import { useEffect, useState } from 'react';
import { apiRequest } from './services/api';
import { Usuario } from './models/Usuario';
import LoginView from './components/LoginView';
import CardapioClienteView from './components/CardapioClienteView';
import PedidosView from './components/PedidosView';
import NovoPedidoView from './components/NovoPedidoView';
import ComandasView from './components/ComandasView';
import ProdutosView from './components/ProdutosView';
import HistoricoView from './components/HistoricoView';
import CozinhaView from './components/CozinhaView';
import UsuariosView from './components/UsuariosView';
import MeuPerfilView from './components/MeuPerfilView';

const STORAGE_TOKEN_KEY = 'restaurante_token';
const STORAGE_USER_KEY = 'restaurante_usuario';

function carregarSessaoSalva() {
  try {
    const tokenSalvo = localStorage.getItem(STORAGE_TOKEN_KEY) || '';
    const usuarioBruto = localStorage.getItem(STORAGE_USER_KEY);
    if (!tokenSalvo || !usuarioBruto) {
      return { token: '', usuario: null };
    }
    const inst = new Usuario(JSON.parse(usuarioBruto));
    if (!inst.login()) {
      return { token: '', usuario: null };
    }
    return { token: tokenSalvo, usuario: inst };
  } catch {
    return { token: '', usuario: null };
  }
}

export default function App() {
  const sessaoInicial = carregarSessaoSalva();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [token, setToken] = useState(sessaoInicial.token);
  const [usuario, setUsuario] = useState(sessaoInicial.usuario);
  const [telaPublica, setTelaPublica] = useState('cardapio'); // 'cardapio' | 'login'
  const [mesaFocoComanda, setMesaFocoComanda] = useState('');
  const [abaAtiva, setAbaAtiva] = useState(() => {
    if (!sessaoInicial.usuario) return 'pedidos';
    if (sessaoInicial.usuario.perfil === 'GERENTE') return 'produtos';
    if (sessaoInicial.usuario.perfil === 'COZINHEIRO') return 'cozinha';
    return 'pedidos';
  });
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    if (token && usuario) {
      localStorage.setItem(STORAGE_TOKEN_KEY, token);
      localStorage.setItem(
        STORAGE_USER_KEY,
        JSON.stringify({
          id: usuario.id,
          nome: usuario.nome,
          email: usuario.email,
          perfil: usuario.perfil,
          ativo: usuario.ativo
        })
      );
    } else {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
      localStorage.removeItem(STORAGE_USER_KEY);
    }
  }, [token, usuario]);

  useEffect(() => {
    function aoExpirar() {
      setToken('');
      setUsuario(null);
      setSenha('');
      setMesaFocoComanda('');
      setTelaPublica('login');
      setErro('Sua sessão expirou. Entre novamente.');
    }
    window.addEventListener('sessao-expirada', aoExpirar);
    return () => window.removeEventListener('sessao-expirada', aoExpirar);
  }, []);

  function abaInicialPorPerfil(instUsuario) {
    if (instUsuario.perfil === 'GERENTE') return 'produtos';
    if (instUsuario.perfil === 'COZINHEIRO') return 'cozinha';
    return 'pedidos';
  }

  async function handleLogin(e) {
    e.preventDefault();
    setErro('');
    setCarregando(true);

    try {
      const dados = await apiRequest('/api/usuarios/login', {
        method: 'POST',
        body: { email, senha }
      });
      const instUsuario = new Usuario(dados.usuario);

      if (!instUsuario.login()) {
        setErro('Este perfil não tem permissão para fazer login.');
        return;
      }

      setToken(dados.token);
      setUsuario(instUsuario);
      setAbaAtiva(abaInicialPorPerfil(instUsuario));
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
    setToken('');
    setUsuario(null);
    setSenha('');
    setMesaFocoComanda('');
    setTelaPublica('cardapio');
  }

  if (!usuario || !token) {
    if (telaPublica === 'login') {
      return (
        <LoginView
          email={email}
          setEmail={setEmail}
          senha={senha}
          setSenha={setSenha}
          onSubmit={handleLogin}
          erro={erro}
          carregando={carregando}
          onAbrirCardapio={() => {
            setErro('');
            setTelaPublica('cardapio');
          }}
        />
      );
    }

    return (
      <CardapioClienteView
        onAbrirLogin={() => {
          setErro('');
          setTelaPublica('login');
        }}
      />
    );
  }

  const abas = [
    { key: 'pedidos', label: 'Pedidos', visivel: usuario.visualizarPedidos() },
    { key: 'novo-pedido', label: 'Novo pedido', visivel: usuario.registrarPedido() },
    { key: 'comandas', label: 'Comandas', visivel: usuario.registrarPedido() },
    { key: 'produtos', label: 'Produtos', visivel: usuario.gerenciarProdutos() },
    { key: 'historico', label: 'Histórico', visivel: usuario.perfil === 'GERENTE' },
    { key: 'usuarios', label: 'Usuários', visivel: usuario.gerenciarUsuarios() },
    { key: 'cozinha', label: 'Cozinha', visivel: usuario.perfil === 'COZINHEIRO' },
    { key: 'meu-perfil', label: 'Meu perfil', visivel: usuario.login() }
  ].filter((a) => a.visivel);

  return (
    <div style={{ minHeight: '100vh' }}>
      <header className="app-header">
        <div className="app-brand">Sistema de Pedidos</div>

        <nav className="app-nav">
          {abas.map((aba) => {
            const ativa = abaAtiva === aba.key;
            return (
              <button
                key={aba.key}
                type="button"
                onClick={() => setAbaAtiva(aba.key)}
                className={`app-nav-btn ${ativa ? 'ativa' : ''}`}
              >
                {aba.label}
              </button>
            );
          })}
        </nav>

        <div className="app-user-bar">
          <span>
            {usuario.nome ? `${usuario.nome} · ` : ''}
            {usuario.getDescricaoPerfil()}
          </span>
          <span>·</span>
          <button type="button" onClick={handleLogout} className="app-logout-btn">
            Sair
          </button>
        </div>
      </header>

      <main className="app-main">
        {abaAtiva === 'pedidos' && usuario.visualizarPedidos() && (
          <PedidosView
            token={token}
            usuario={usuario}
            onIrNovoPedido={() => setAbaAtiva('novo-pedido')}
          />
        )}

        {abaAtiva === 'novo-pedido' && usuario.registrarPedido() && (
          <NovoPedidoView
            token={token}
            onPedidoCriado={() => setAbaAtiva('pedidos')}
            onAbrirComandaMesa={(nomeMesa) => {
              setMesaFocoComanda(nomeMesa);
              setAbaAtiva('comandas');
            }}
          />
        )}

        {abaAtiva === 'comandas' && usuario.registrarPedido() && (
          <ComandasView
            token={token}
            mesaInicial={mesaFocoComanda}
            onIrNovoPedido={() => setAbaAtiva('novo-pedido')}
          />
        )}

        {abaAtiva === 'produtos' && usuario.gerenciarProdutos() && (
          <ProdutosView token={token} />
        )}

        {abaAtiva === 'historico' && usuario.perfil === 'GERENTE' && (
          <HistoricoView token={token} />
        )}

        {abaAtiva === 'usuarios' && usuario.gerenciarUsuarios() && (
          <UsuariosView
            token={token}
            usuario={usuario}
            onAtualizarUsuario={(atualizado) => setUsuario(atualizado)}
          />
        )}

        {abaAtiva === 'cozinha' && usuario.perfil === 'COZINHEIRO' && (
          <CozinhaView token={token} />
        )}

        {abaAtiva === 'meu-perfil' && usuario.login() && (
          <MeuPerfilView
            token={token}
            usuario={usuario}
            onAtualizarUsuario={(atualizado) => setUsuario(atualizado)}
          />
        )}
      </main>
    </div>
  );
}
