export function normalizarNomeMesa(valor) {
  const limpo = String(valor || '').trim();
  if (!limpo) return '';

  const matchNumero = limpo.match(/^(?:mesa\s*)?0*(\d+)$/i);
  if (matchNumero) {
    const num = parseInt(matchNumero[1], 10);
    if (num > 0) {
      return `Mesa ${String(num).padStart(2, '0')}`;
    }
  }

  return limpo
    .toLowerCase()
    .replace(/\b\w/g, (letra) => letra.toUpperCase());
}
