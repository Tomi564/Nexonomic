// Custom Keystatic OAuth callback - handles non-expiring GitHub tokens
import type { APIRoute } from 'astro';
import { encryptValue, expireCookie, isSafeKeystaticFrom, makeCookie, parseCookies } from '../../../../../utils/keystaticAuth';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const reqUrl = new URL(request.url);
  const code = reqUrl.searchParams.get('code');
  const state = reqUrl.searchParams.get('state');
  const errorDescription = reqUrl.searchParams.get('error_description');

  if (errorDescription) {
    return new Response(`GitHub devolvió un error al iniciar sesión:\n${errorDescription}`, { status: 400 });
  }

  const clientId = process.env.KEYSTATIC_GITHUB_CLIENT_ID!;
  const clientSecret = process.env.KEYSTATIC_GITHUB_CLIENT_SECRET!;
  const ksSecret = process.env.KEYSTATIC_SECRET!;
  const isProd = process.env.NODE_ENV === 'production';

  if (!code) {
    return new Response('Bad Request', { status: 400 });
  }

  // Protección CSRF: el `state` tiene que coincidir con la cookie que puso /login.
  // ('close' es el flujo de instalación de la GitHub App que usa Keystatic internamente.)
  const cookies = parseCookies(request.headers.get('cookie'));
  const stateCookie = state && /^[a-f0-9]{20,64}$/.test(state) ? cookies[`ks-${state}`] : undefined;
  if (state !== 'close' && !stateCookie) {
    return new Response(
      'La sesión de inicio expiró o no es válida. Volvé a /keystatic e iniciá sesión de nuevo.',
      { status: 401, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }
  const from = stateCookie && stateCookie !== '-' && isSafeKeystaticFrom(stateCookie) ? stateCookie : '';

  // Exchange code for token
  const tokenUrl = new URL('https://github.com/login/oauth/access_token');
  tokenUrl.searchParams.set('client_id', clientId);
  tokenUrl.searchParams.set('client_secret', clientSecret);
  tokenUrl.searchParams.set('code', code);
  tokenUrl.searchParams.set('redirect_uri', `${reqUrl.origin}/api/keystatic/github/oauth/callback`);

  const tokenRes = await fetch(tokenUrl, {
    method: 'POST',
    headers: { Accept: 'application/json' },
  });

  let tokenBody: Record<string, unknown> = {};
  try {
    tokenBody = await tokenRes.json() as Record<string, unknown>;
  } catch {
    return new Response('Authorization failed', { status: 401 });
  }

  if (!tokenRes.ok || tokenBody.error || !tokenBody.access_token) {
    return new Response('Authorization failed', { status: 401 });
  }

  const accessToken = tokenBody.access_token as string;
  // For non-expiring tokens, store access_token as "refresh token"
  const refreshToken = (tokenBody.refresh_token as string | undefined) ?? accessToken;
  const expiresIn = (tokenBody.expires_in as number | undefined) ?? 28800;
  const refreshExpiresIn = (tokenBody.refresh_token_expires_in as number | undefined) ?? 15897600;

  const encryptedRefresh = await encryptValue(refreshToken, ksSecret);

  const headers = new Headers();
  headers.append('Set-Cookie', makeCookie('keystatic-gh-access-token', accessToken, expiresIn, { secure: isProd }));
  headers.append('Set-Cookie', makeCookie('keystatic-gh-refresh-token', encryptedRefresh, refreshExpiresIn, { httpOnly: true, secure: isProd }));
  if (state && state !== 'close') headers.append('Set-Cookie', expireCookie(`ks-${state}`));

  if (state === 'close') {
    headers.set('Content-Type', 'text/html');
    return new Response(
      "<script>localStorage.setItem('ks-refetch-installations', 'true');window.close();</script>",
      { status: 200, headers }
    );
  }

  headers.append('Location', from ? `/keystatic/${from}` : '/keystatic');
  return new Response(null, { status: 307, headers });
};
