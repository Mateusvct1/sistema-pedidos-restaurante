const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export async function apiRequest(endpoint, { method = 'GET', body, token } = {}) {
  const headers = {
    'Content-Type': 'application/json'
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const texto = await response.text();

  let data = null;
  if (contentType.includes('application/json')) {
    try {
      data = texto ? JSON.parse(texto) : null;
    } catch {
      throw new Error(`Resposta JSON inválida do servidor (${response.status}).`);
    }
  } else if (texto) {
    try {
      data = JSON.parse(texto);
    } catch {
      if (!response.ok) {
        throw new Error(`Erro ${response.status} ao acessar ${endpoint}.`);
      }
      throw new Error(`Resposta inesperada do servidor em ${endpoint}.`);
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      window.dispatchEvent(new Event('sessao-expirada'));
    }
    throw new Error(data?.error || data?.message || `Erro ${response.status} na comunicação com o servidor.`);
  }

  return data;
}
