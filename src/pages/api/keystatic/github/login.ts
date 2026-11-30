import type { APIRoute } from 'astro';
import { isSafeKeystaticFrom, randomHex } from '../../../../utils/keystaticAuth';

export const prerender = false;

/**
 * Inicio del login de GitHub para Keystatic.
 * Siempre genera un `state` aleatorio y lo guarda en una cookie HttpOnly; el callback
 * verifica que coincida (protección CSRF del flujo OAuth).
 */
export const GET: APIRoute = async ({ request }) => {
  const reqUrl = new URL(request.url);
  const rawFrom = reqUrl.searchParams.get('from') ?? '';
  const from = rawFrom && rawFrom !== '/' && isSafeKeystaticFrom(rawFrom) ? rawFrom : '';

  const clientId = process.env.KEYSTATIC_GITHUB_CLIENT_ID;
  if (!clientId) {
    return new Response('Falta configurar KEYSTATIC_GITHUB_CLIENT_ID', { status: 500 });
  }
  const isProd = process.env.NODE_ENV === 'production';

  const state = randomHex(16);

  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', `${reqUrl.origin}/api/keystatic/github/oauth/callback`);
  url.searchParams.set('scope', 'public_repo');
  url.searchParams.set('state', state);

  // El valor guarda a dónde volver en el panel ('' = inicio de /keystatic). Vence en 10 minutos.
  const cookie = [
    `ks-${state}=${encodeURIComponent(from || '-')}`,
    'Path=/',
    `Max-Age=${60 * 10}`,
    'SameSite=Lax',
    'HttpOnly',
    ...(isProd ? ['Secure'] : []),
  ].join('; ');

  return new Response(null, {
    status: 307,
    headers: {
      Location: url.toString(),
      'Set-Cookie': cookie,
    },
  });
};
