// Custom Keystatic refresh-token - handles non-expiring GitHub tokens
import type { APIRoute } from 'astro';
import { decryptValue, encryptValue, makeCookie, parseCookies } from '../../../../utils/keystaticAuth';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const ksSecret = process.env.KEYSTATIC_SECRET!;
  const clientId = process.env.KEYSTATIC_GITHUB_CLIENT_ID!;
  const clientSecret = process.env.KEYSTATIC_GITHUB_CLIENT_SECRET!;
  const isProd = process.env.NODE_ENV === 'production';

  const cookies = parseCookies(request.headers.get('cookie'));
  const encryptedRefresh = cookies['keystatic-gh-refresh-token'];

  if (!encryptedRefresh) {
    return new Response('Authorization failed', { status: 401 });
  }

  let storedToken: string;
  try {
    storedToken = await decryptValue(encryptedRefresh, ksSecret);
  } catch {
    return new Response('Authorization failed', { status: 401 });
  }

  let accessToken = storedToken;
  let refreshToken = storedToken;
  let expiresIn = 28800;
  let refreshExpiresIn = 15897600;

  // Try using storedToken as a real refresh token first
  if (storedToken.startsWith('ghr_')) {
    const tokenUrl = new URL('https://github.com/login/oauth/access_token');
    tokenUrl.searchParams.set('client_id', clientId);
    tokenUrl.searchParams.set('client_secret', clientSecret);
    tokenUrl.searchParams.set('grant_type', 'refresh_token');
    tokenUrl.searchParams.set('refresh_token', storedToken);

    const tokenRes = await fetch(tokenUrl, {
      method: 'POST',
      headers: { Accept: 'application/json' },
    });

    if (tokenRes.ok) {
      const body = await tokenRes.json() as Record<string, unknown>;
      if (body.access_token) {
        accessToken = body.access_token as string;
        refreshToken = (body.refresh_token as string | undefined) ?? storedToken;
        expiresIn = (body.expires_in as number | undefined) ?? 28800;
        refreshExpiresIn = (body.refresh_token_expires_in as number | undefined) ?? 15897600;
      }
    }
  }
  // If storedToken starts with 'gho_' it's a non-expiring access token — use as-is

  const encryptedNew = await encryptValue(refreshToken, ksSecret);

  const headers = new Headers();
  headers.append('Set-Cookie', makeCookie('keystatic-gh-access-token', accessToken, expiresIn, { secure: isProd }));
  headers.append('Set-Cookie', makeCookie('keystatic-gh-refresh-token', encryptedNew, refreshExpiresIn, { httpOnly: true, secure: isProd }));

  return new Response('', { status: 200, headers });
};
