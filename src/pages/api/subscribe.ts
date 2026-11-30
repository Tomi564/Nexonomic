import type { APIRoute } from 'astro';

export const prerender = false;

const KIT_FORM_ID = import.meta.env.KIT_FORM_ID || '9228149';
/** Validación razonable de formato (la verificación real la hace Kit con el email de confirmación). */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const POST: APIRoute = async ({ request }) => {
  // Solo aceptamos pedidos que vengan del propio sitio (evita uso desde otros dominios).
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return json({ error: 'Origen no permitido' }, 403);
  }

  let email = '';
  let honeypot = '';
  try {
    const body = await request.json();
    email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    honeypot = typeof body?.website === 'string' ? body.website.trim() : '';
  } catch {
    return json({ error: 'Pedido inválido' }, 400);
  }

  // Campo trampa completado → es un bot. Respondemos OK sin suscribir a nadie.
  if (honeypot) {
    return json({ ok: true }, 200);
  }

  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return json({ error: 'Email inválido' }, 400);
  }

  const apiKey = import.meta.env.KIT_API_KEY;
  if (!apiKey) {
    console.error('[subscribe] Falta la variable de entorno KIT_API_KEY');
    return json({ error: 'Newsletter no configurado' }, 500);
  }

  try {
    const res = await fetch(`https://api.convertkit.com/v3/forms/${KIT_FORM_ID}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey, email }),
    });

    if (!res.ok) {
      console.error('[subscribe] Kit respondió', res.status);
      return json({ error: 'Error al suscribir' }, 502);
    }

    return json({ ok: true }, 200);
  } catch (err) {
    console.error('[subscribe]', err);
    return json({ error: 'Error interno' }, 500);
  }
};
