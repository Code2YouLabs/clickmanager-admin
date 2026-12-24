export const DESTINO_ADMIN = '/v2/dashboard';

export function destinoAdmin(destino?: string | null): string {
  if (!destino?.startsWith('/') || destino.startsWith('//') || destino.includes('\\')) {
    return DESTINO_ADMIN;
  }

  try {
    const caminho = decodeURIComponent(destino.split(/[?#]/, 1)[0]);
    return /^\/(?!\/)/.test(caminho) && !/[\\\x00-\x1f]/.test(caminho)
      && !/^\/(login|authentication|alterar-senha)(?:[\/;]|$)/.test(caminho) ? destino : DESTINO_ADMIN;
  } catch {
    return DESTINO_ADMIN;
  }
}

export function entradaAdmin(entrada: '/login' | '/alterar-senha', continuar?: string | null): string {
  const destino = destinoAdmin(continuar);
  return destino === DESTINO_ADMIN ? entrada : entrada + '?continuar=' + encodeURIComponent(destino);
}
