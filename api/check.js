// Comprueba el código de administrador sin mostrarlo en la página.
async function handler(request) {
  const want = process.env.ADMIN_CODE || '';
  if (!want) return Response.json({ ok: false, reason: 'no_code_configured' }, { status: 503 });
  const ok = (request.headers.get('x-admin-code') || '') === want;
  return Response.json({ ok }, { status: ok ? 200 : 401, headers: { 'cache-control': 'no-store' } });
}

// Vercel usa estas exportaciones (formato estándar de la web).
export const GET = handler;
export const POST = handler;
